import { lazy, Suspense } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import AppLayout from "./components/AppLayout.jsx";
import { LoadingState } from "./components/UI.jsx";
import { useAuth } from "./context/AuthContext.jsx";
import("./pages/Budget.jsx")
import("./pages/Schemes.jsx")

const Auth = lazy(() => import("./pages/Auth.jsx"));
const Analytics = lazy(() => import("./pages/Analytics.jsx"));
const Budget = lazy(() => import("./pages/Budget.jsx"));
const Dashboard = lazy(() => import("./pages/Dashboard.jsx"));
const FinancialGoals = lazy(() => import("./pages/FinancialGoals.jsx"));
const FinancialGoalForm = lazy(() => import("./pages/FinancialGoalForm.jsx"));
const FinancialGoalDetails = lazy(() => import("./pages/FinancialGoalDetails.jsx"));
const Reports = lazy(() => import("./pages/Reports.jsx"));
const Schemes = lazy(() => import("./pages/Schemes.jsx"));
const TransactionForm = lazy(() => import("./components/TransactionForm.jsx"));
const Transactions = lazy(() => import("./pages/Transactions.jsx"));

export default function App() {
  const { user, loading } = useAuth();
  if (loading) return <LoadingState />;
  return (
    <Suspense fallback={<LoadingState />}>
      <Routes>
        <Route path="/login" element={<Auth mode="login" />} />
        <Route path="/register" element={<Auth mode="register" />} />
        <Route element={<AppLayout />}>
          <Route index element={user ? <Dashboard /> : <Navigate to="/login" replace />} />
          <Route path="transactions" element={user ? <Transactions /> : <Navigate to="/login" replace />} />
          <Route path="transactions/new" element={user ? <TransactionForm /> : <Navigate to="/login" replace />} />
          <Route path="transactions/:id/edit" element={user ? <TransactionForm /> : <Navigate to="/login" replace />} />
          <Route path="analytics" element={user ? <Analytics /> : <Navigate to="/login" replace />} />
          <Route path="budget" element={user ? <Budget /> : <Navigate to="/login" replace />} />
          <Route path="goals" element={user ? <FinancialGoals /> : <Navigate to="/login" replace />} />
          <Route path="goals/new" element={user ? <FinancialGoalForm /> : <Navigate to="/login" replace />} />
          <Route path="goals/:id/edit" element={user ? <FinancialGoalForm /> : <Navigate to="/login" replace />} />
          <Route path="goals/:id" element={user ? <FinancialGoalDetails /> : <Navigate to="/login" replace />} />
          <Route path="reports" element={user ? <Reports /> : <Navigate to="/login" replace />} />
          <Route path="schemes" element={user ? <Schemes /> : <Navigate to="/login" replace />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </Suspense>
  );
}
