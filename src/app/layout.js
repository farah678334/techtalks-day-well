import "./globals.css";
import AuthProvider from "../components/auth/AuthProvider";
import AppHeader from "../components/AppHeader";
import RouteProtection from "../components/auth/RouteProtection";
import ThemeSync from "../components/ThemeSync";

export const metadata = {
  title: "Day Well",
  description: "One simple daily plan for your health routine",
};

const themeScript = `try{if(localStorage.getItem("daywell-theme")==="dark"){document.documentElement.setAttribute("data-theme","dark")}}catch(e){}`;

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <AuthProvider>
          <ThemeSync />
          <AppHeader />
          <RouteProtection>{children}</RouteProtection>
        </AuthProvider>
      </body>
    </html>
  );
}