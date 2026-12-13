import "./globals.css";
import AuthProvider from "../components/auth/AuthProvider";
import Header from "../components/Header";
import RouteProtection from "../components/auth/RouteProtection";

export const metadata = {
  title: "Day Well",
  description: "One simple daily plan for your health routine",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <AuthProvider>
          <Header />
          <RouteProtection>{children}</RouteProtection>
        </AuthProvider>
      </body>
    </html>
  );
}
