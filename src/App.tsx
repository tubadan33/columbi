import "./App.css";
import { AppShell } from "./components/layout/AppShell";
import { ToastContainer } from "./components/shared/Toast";

function App() {
  return (
    <>
      <AppShell />
      <ToastContainer />
    </>
  );
}

export default App;
