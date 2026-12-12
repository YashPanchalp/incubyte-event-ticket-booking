import PlaceholderPage from "../components/common/PlaceholderPage.jsx";

function RegisterPage() {
  return (
    <PlaceholderPage
      title="Create Account"
      subtitle="Join StagePass to book upcoming live events"
      routeLabel="/register"
      description="Registration foundation placeholder. Name, email, and password registration connected to POST /api/auth/register will be implemented here."
      primaryActionLabel="Already Registered? Sign In"
      primaryActionTo="/login"
    />
  );
}

export default RegisterPage;
