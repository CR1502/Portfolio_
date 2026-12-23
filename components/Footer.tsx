import MotionToggle from "./MotionToggle";

export default function Footer() {
  return (
    <footer className="end">
      <p>© {new Date().getFullYear()} Craig Lionel Roberts</p>
      <div>
        <MotionToggle />
        <a href="#home">Back to top</a>
      </div>
    </footer>
  );
}
