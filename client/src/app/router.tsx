import { createBrowserRouter, Navigate, RouterProvider } from 'react-router-dom';
import { AppShell } from '../components/layout/AppShell';
import { AuthLayout } from '../features/auth/components/AuthLayout/AuthLayout';
import { AuthStartPage } from '../features/auth/pages/AuthStartPage';
import { CheckEmailPage } from '../features/auth/pages/CheckEmailPage';
import { ForgotPasswordPage } from '../features/auth/pages/ForgotPasswordPage';
import { LoginPage } from '../features/auth/pages/LoginPage';
import { OnboardingAllergiesPage } from '../features/auth/pages/OnboardingAllergiesPage';
import { OnboardingDietPage } from '../features/auth/pages/OnboardingDietPage';
import { OnboardingGoalPage } from '../features/auth/pages/OnboardingGoalPage';
import { OnboardingMealsPage } from '../features/auth/pages/OnboardingMealsPage';
import { PasswordResetSuccessPage } from '../features/auth/pages/PasswordResetSuccessPage';
import { RegisterPage } from '../features/auth/pages/RegisterPage';
import { ResetPasswordPage } from '../features/auth/pages/ResetPasswordPage';
import { WelcomePage } from '../features/auth/pages/WelcomePage';
import { FavoritesPage } from '../features/favorites/pages/FavoritesPage';
import { HomePage } from '../features/home/pages/HomePage';
import { WeeklyMenuPage } from '../features/menu/pages/WeeklyMenuPage';
import { ProfilePage } from '../features/profile/pages/ProfilePage';
import { RecipeDetailsPage } from '../features/recipes/pages/RecipeDetailsPage';
import { RecipesPage } from '../features/recipes/pages/RecipesPage';
import { getAuthToken } from '../lib/auth';

function RequireAuth() {
  return getAuthToken() ? <AppShell /> : <Navigate replace to="/auth/welcome" />;
}

const router = createBrowserRouter([
  {
    path: '/auth',
    element: <AuthLayout />,
    children: [
      {
        index: true,
        element: <Navigate replace to="welcome" />,
      },
      {
        path: 'welcome',
        element: <WelcomePage />,
      },
      {
        path: 'start',
        element: <AuthStartPage />,
      },
      {
        path: 'login',
        element: <LoginPage />,
      },
      {
        path: 'register',
        element: <RegisterPage />,
      },
      {
        path: 'forgot-password',
        element: <ForgotPasswordPage />,
      },
      {
        path: 'check-email',
        element: <CheckEmailPage />,
      },
      {
        path: 'reset-password',
        element: <ResetPasswordPage />,
      },
      {
        path: 'reset-success',
        element: <PasswordResetSuccessPage />,
      },
      {
        path: 'onboarding/goal',
        element: <OnboardingGoalPage />,
      },
      {
        path: 'onboarding/diet',
        element: <OnboardingDietPage />,
      },
      {
        path: 'onboarding/allergies',
        element: <OnboardingAllergiesPage />,
      },
      {
        path: 'onboarding/meals',
        element: <OnboardingMealsPage />,
      },
    ],
  },
  {
    path: '/',
    element: <RequireAuth />,
    children: [
      {
        index: true,
        element: <HomePage />,
      },
      {
        path: 'recipes',
        element: <RecipesPage />,
      },
      {
        path: 'recipes/:recipeId',
        element: <RecipeDetailsPage />,
      },
      {
        path: 'favorites',
        element: <FavoritesPage />,
      },
      {
        path: 'my-menu',
        element: <WeeklyMenuPage />,
      },
      {
        path: 'profile',
        element: <ProfilePage />,
      },
    ],
  },
]);

export function AppRouter() {
  return <RouterProvider router={router} />;
}
