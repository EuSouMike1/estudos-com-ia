import React from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { useAuth } from "./hooks/useAuth";
import { AuthPage } from "./pages/AuthPage";
import { AppShell } from "./components/layout/AppShell";
import { DashboardPage } from "./pages/DashboardPage";
import { SubjectsLibraryPage } from "./pages/SubjectsLibraryPage";
import { TopicStudyPage } from "./pages/TopicStudyPage";
import { DiagnosticPage } from "./pages/DiagnosticPage";
import { ActivityGeneratorPage } from "./pages/ActivityGeneratorPage";
import { IntegratedReviewPage } from "./pages/IntegratedReviewPage";
import { ExamSimulatorPage } from "./pages/ExamSimulatorPage";
import { CodeLabPage } from "./pages/CodeLabPage";
import { NotesFavoritesPage } from "./pages/NotesFavoritesPage";

export const App: React.FC = () => {
  const { user, loading, signOut } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <Loader2 className="h-6 w-6 animate-spin text-indigo-600" />
      </div>
    );
  }

  if (!user) {
    return <AuthPage />;
  }

  return (
    <Routes>
      <Route
        element={
          <AppShell
            userEmail={user.email ?? "Estudante"}
            onSignOut={() => void signOut()}
          />
        }
      >
        <Route path="/" element={<DashboardPage userId={user.id} />} />
        <Route
          path="/disciplinas"
          element={<SubjectsLibraryPage userId={user.id} />}
        />
        <Route
          path="/estudar/:topicId"
          element={<TopicStudyPage userId={user.id} />}
        />
        <Route
          path="/diagnostico"
          element={<DiagnosticPage userId={user.id} />}
        />
        <Route
          path="/atividades"
          element={<ActivityGeneratorPage userId={user.id} />}
        />
        <Route
          path="/revisao-integrada"
          element={<IntegratedReviewPage userId={user.id} />}
        />
        <Route
          path="/simulados"
          element={<ExamSimulatorPage userId={user.id} />}
        />
        <Route path="/laboratorio" element={<CodeLabPage />} />
        <Route
          path="/anotacoes"
          element={<NotesFavoritesPage userId={user.id} />}
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
};

export default App;