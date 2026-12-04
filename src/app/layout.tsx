import { Footer } from "@/components/Footer";
import "./globals.css";
import { Header } from "@/components/Header";
import { ThemeProvider } from "@/components/ThemeProvider";

export default function RootLayout(props: React.PropsWithChildren<{}>) {
  return (
    <html
      lang="en"
      className="flex justify-center bg-page scroll-smooth"
      suppressHydrationWarning
    >
      <body className="w-full bg-page">
        <ThemeProvider>
          <Header />
          <div className="bg-content">{props.children}</div>
          <Footer />
        </ThemeProvider>
      </body>
    </html>
  );
}
