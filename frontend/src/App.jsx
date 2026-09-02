import { BrowserRouter, Routes, Route } from "react-router-dom";

// Pages will be imported here as they're built, e.g.:
// import Login from "./pages/Login";
// import Dashboard from "./pages/Dashboard";
// import Module from "./pages/Module";
// import Quiz from "./pages/Quiz";
// import KnowledgeHub from "./pages/KnowledgeHub";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<div>EduRights — coming soon</div>} />
        {/* <Route path="/login" element={<Login />} /> */}
        {/* <Route path="/dashboard" element={<Dashboard />} /> */}
        {/* <Route path="/modules/:id" element={<Module />} /> */}
        {/* <Route path="/quiz/:moduleId" element={<Quiz />} /> */}
        {/* <Route path="/knowledge-hub" element={<KnowledgeHub />} /> */}
      </Routes>
    </BrowserRouter>
  );
}

export default App;
