import { Redirect } from 'expo-router';

// Google sign-in returns here. The sign-in screen finishes the job; this just avoids a "not found" page.
export default function AuthCallback() {
  return <Redirect href="/" />;
}
