const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
require('dotenv').config();

const Recipe = require('./models/Recipe');
const { connectDB } = require('./config/db');

const DEFAULT_JSON_FILE = 'recipes_backup.json';
const SUPPORTED_IMAGE_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.webp', '.avif']);
const RECIPE_IMAGES_DIR = path.join(__dirname, 'public', 'recipe-images');
const FEATURED_IMAGES_DIR = path.join(RECIPE_IMAGES_DIR, 'ff');
const DEFAULT_IMAGE_FILE = 'dish.png';

function printUsage() {
  console.log(`
Usage:
  node recipe-data-cli.js export [--file <file.json>]
  node recipe-data-cli.js images [--base-url <url>] [--dry-run]
  node recipe-data-cli.js import [--file <file.json>] [--dry-run]
  node recipe-data-cli.js restore [--file <file.json>] [--base-url <url>] [--dry-run]

Commands:
  export  Save every recipe from MongoDB to JSON.
  images  Use id-named images from public/recipe-images/ff and dish.png for all others.
  import  Upsert recipes from JSON by _id without deleting other recipes.
  restore Import recipes from JSON, then assign ff/dish.png images.

Defaults:
  --file ${DEFAULT_JSON_FILE}
  --base-url IMAGE_BASE_URL or http://localhost:5000
`.trim());
}

function parseArguments(argv) {
  const [command, ...values] = argv;
  const options = {
    command,
    dryRun: false,
    file: DEFAULT_JSON_FILE,
    baseUrl: process.env.IMAGE_BASE_URL || 'http://localhost:5000',
  };

  for (let index = 0; index < values.length; index += 1) {
    const value = values[index];

    if (value === '--dry-run') {
      options.dryRun = true;
      continue;
    }

    if (value === '--file' || value === '--base-url') {
      const optionValue = values[index + 1];

      if (!optionValue || optionValue.startsWith('--')) {
        throw new Error(`Missing value after ${value}.`);
      }

      if (value === '--file') {
        options.file = optionValue;
      } else {
        options.baseUrl = optionValue;
      }

      index += 1;
      continue;
    }

    throw new Error(`Unknown option: ${value}`);
  }

  return options;
}

function resolveJsonFile(fileName) {
  return path.isAbsolute(fileName) ? fileName : path.join(__dirname, fileName);
}

function normalizeBaseUrl(baseUrl) {
  return String(baseUrl).replace(/\/$/, '');
}

function isRecipeObjectId(value) {
  return mongoose.Types.ObjectId.isValid(value)
    && String(new mongoose.Types.ObjectId(value)) === String(value);
}

function getFeaturedImageMap() {
  if (!fs.existsSync(FEATURED_IMAGES_DIR)) {
    return new Map();
  }

  return new Map(
    fs
      .readdirSync(FEATURED_IMAGES_DIR, { withFileTypes: true })
      .filter((entry) => entry.isFile())
      .map((entry) => entry.name)
      .filter((fileName) => SUPPORTED_IMAGE_EXTENSIONS.has(path.extname(fileName).toLowerCase()))
      .map((fileName) => [path.parse(fileName).name, fileName])
      .filter(([recipeId]) => isRecipeObjectId(recipeId)),
  );
}

async function exportRecipes(fileName) {
  const targetPath = resolveJsonFile(fileName);
  const recipes = await Recipe.find({}).lean();

  fs.writeFileSync(targetPath, JSON.stringify(recipes, null, 2), 'utf8');
  console.log(`Exported recipes: ${recipes.length}`);
  console.log(`Output file: ${targetPath}`);
}

async function assignImages(options) {
  const fallbackImagePath = path.join(RECIPE_IMAGES_DIR, DEFAULT_IMAGE_FILE);

  if (!fs.existsSync(fallbackImagePath)) {
    throw new Error(`Default recipe image was not found: ${fallbackImagePath}`);
  }

  const featuredImages = getFeaturedImageMap();
  const imageBaseUrl = normalizeBaseUrl(options.baseUrl);
  const fallbackUrl = `${imageBaseUrl}/static/recipe-images/${DEFAULT_IMAGE_FILE}`;
  const recipes = await Recipe.find({}).select('_id imageUrl').lean();
  const operations = [];
  let featuredCount = 0;
  let fallbackCount = 0;

  for (const recipe of recipes) {
    const recipeId = String(recipe._id);
    const featuredFile = featuredImages.get(recipeId);
    const imageUrl = featuredFile
      ? `${imageBaseUrl}/static/recipe-images/ff/${encodeURIComponent(featuredFile)}`
      : fallbackUrl;

    if (featuredFile) {
      featuredCount += 1;
    } else {
      fallbackCount += 1;
    }

    if (recipe.imageUrl !== imageUrl) {
      operations.push({
        updateOne: {
          filter: { _id: recipe._id },
          update: { $set: { imageUrl } },
        },
      });
    }
  }

  console.log(`Recipes found: ${recipes.length}`);
  console.log(`Recipes matched to ff images: ${featuredCount}`);
  console.log(`Recipes assigned dish.png: ${fallbackCount}`);
  console.log(`${options.dryRun ? 'Would update' : 'Recipes needing update'}: ${operations.length}`);

  if (options.dryRun || operations.length === 0) {
    if (options.dryRun) {
      console.log('Dry run only. Re-run without --dry-run to write image URLs.');
    }
    return;
  }

  const result = await Recipe.bulkWrite(operations);
  console.log(`Recipes updated: ${result.modifiedCount}`);
}

function parseRecipeJson(fileName) {
  const sourcePath = resolveJsonFile(fileName);

  if (!fs.existsSync(sourcePath)) {
    throw new Error(`JSON file was not found: ${sourcePath}`);
  }

  const data = JSON.parse(fs.readFileSync(sourcePath, 'utf8'));

  if (!Array.isArray(data)) {
    throw new Error('Recipe JSON must contain an array of recipes.');
  }

  const invalidRecord = data.find((recipe) => !recipe || !isRecipeObjectId(recipe._id));

  if (invalidRecord) {
    throw new Error('Every imported recipe must have a valid MongoDB _id.');
  }

  return { data, sourcePath };
}

async function importRecipes(fileName, dryRun) {
  const { data, sourcePath } = parseRecipeJson(fileName);
  const existingIds = await Recipe.find({
    _id: { $in: data.map((recipe) => recipe._id) },
  }).distinct('_id');
  const existingIdSet = new Set(existingIds.map(String));
  const insertCount = data.filter((recipe) => !existingIdSet.has(String(recipe._id))).length;
  const updateCount = data.length - insertCount;

  console.log(`Input file: ${sourcePath}`);
  console.log(`Recipes in file: ${data.length}`);
  console.log(`${dryRun ? 'Would update' : 'Recipes to update'}: ${updateCount}`);
  console.log(`${dryRun ? 'Would insert' : 'Recipes to insert'}: ${insertCount}`);

  if (dryRun || data.length === 0) {
    if (dryRun) {
      console.log('Dry run only. Re-run without --dry-run to import recipes.');
    }
    return;
  }

  const operations = data.map((recipe) => ({
    replaceOne: {
      filter: { _id: recipe._id },
      replacement: recipe,
      upsert: true,
    },
  }));

  const result = await Recipe.bulkWrite(operations);
  console.log(`Recipes modified: ${result.modifiedCount}`);
  console.log(`Recipes inserted: ${result.upsertedCount}`);
}

async function restoreRecipes(options) {
  console.log('Step 1/2: Import recipes from JSON');
  await importRecipes(options.file, options.dryRun);
  console.log('');
  console.log('Step 2/2: Assign local recipe images');
  await assignImages(options);
}

async function run() {
  const options = parseArguments(process.argv.slice(2));

  if (!options.command || options.command === '--help' || options.command === 'help') {
    printUsage();
    return;
  }

  if (!['export', 'images', 'import', 'restore'].includes(options.command)) {
    printUsage();
    throw new Error(`Unknown command: ${options.command}`);
  }

  await connectDB();

  if (options.command === 'export') {
    await exportRecipes(options.file);
    return;
  }

  if (options.command === 'images') {
    await assignImages(options);
    return;
  }

  if (options.command === 'import') {
    await importRecipes(options.file, options.dryRun);
    return;
  }

  await restoreRecipes(options);
}

run()
  .catch((error) => {
    console.error('Recipe data operation failed:', error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.connection.close();
  });
