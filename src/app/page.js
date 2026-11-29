import Header from "../components/Header";
import Hero from "../components/Hero";
import WhoIsDaywellFor from "../components/WhoIsDaywellFor";
import Features from "../components/Features";
import FAQ from "../components/FAQ";
import Footer, { FinalCTA } from "../components/Footer";

export default function Home() {
  return (
    <>
      <Header />
      <main id="main-content">
        <Hero />
        <WhoIsDaywellFor />
        <Features />
        <FAQ />
        <FinalCTA />
      </main>
      <Footer />
    </>
  );
}
