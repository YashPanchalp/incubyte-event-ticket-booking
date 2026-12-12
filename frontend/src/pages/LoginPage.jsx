import PlaceholderPage from "../components/common/PlaceholderPage.jsx";

function LoginPage() {
  return (
    <PlaceholderPage
      title="Sign In"
      subtitle="Access your bookings and ticket passes"
      routeLabel="/login"
      description="Authentication foundation placeholder. Email and password sign-in integrated with POST /api/auth/login will be implemented here."
      primaryActionLabel="Create Account"
      primaryActionTo="/register"
    />
  );
}

export default LoginPage;
