import PlaceholderPage from "../components/common/PlaceholderPage.jsx";

function NotFoundPage() {
  return (
    <PlaceholderPage
      title="Page Not Found"
      subtitle="The requested route does not exist"
      routeLabel="*"
      description="We could not find the page you were looking for. Return to the home screen to browse upcoming events."
    />
  );
}

export default NotFoundPage;
