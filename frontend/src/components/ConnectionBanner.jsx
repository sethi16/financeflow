import { useEffect, useState } from "react";
import api from "../api/client.js";

// Calls /api/health/ once and tells you exactly what is not connected.
export default function ConnectionBanner() {
  const [problem, setProblem] = useState("");

  useEffect(() => {
    api.get("/health/")
      .then(() => setProblem(""))
      .catch((err) => {
        if (!err.response) {
          setProblem("Frontend cannot reach the backend. Start Django (python manage.py runserver) and reload this page.");
        } else if (err.response.status === 503) {
          setProblem(err.response.data?.database || "Django is running but MySQL is not reachable. Check backend/.env.");
        } else {
          setProblem(`Backend answered with error ${err.response.status}. Check the Django terminal.`);
        }
      });
  }, []);

  if (!problem) return null;
  return <p role="alert" className="bg-red-50 px-4 py-3 text-center text-sm text-red-700">{problem}</p>;
}
