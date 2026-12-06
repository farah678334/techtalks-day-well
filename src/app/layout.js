import "./globals.css";
import AuthProvider from "../components/auth/AuthProvider";

export const metadata = {
  title: "Day Well",
  description: "One simple daily plan for your health routine",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
