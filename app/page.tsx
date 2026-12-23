import Contact from "@/components/Contact";
import Education from "@/components/Education";
import Experience from "@/components/Experience";
import Footer from "@/components/Footer";
import Header from "@/components/Header";
import Hero from "@/components/Hero";
import Notes from "@/components/Notes";
import Particles from "@/components/Particles";
import Projects from "@/components/Projects";
import Tools from "@/components/Tools";

export default function Home() {
  return (
    <>
      <Particles />
      <a className="skip" href="#main">
        Skip to content
      </a>
      <Header />
      <main id="main">
        <Hero />
        <Projects />
        <div data-shape="field" data-side="center">
          <Experience />
          <Education />
          <Tools />
        </div>
        <Contact />
      </main>
      <Footer />
      <Notes />
    </>
  );
}
