import "./globals.css";
import AuthProvider from "../components/auth/AuthProvider";
import Header from "../components/Header";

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
          {children}
        </AuthProvider>
      </body>
    </html>
  );
}
