import { Navigate, Route, Routes } from "react-router-dom";
import { SignIn } from "@clerk/react";
import { Toaster } from "sonner";
import { useAdmin } from "./lib/auth";
import { authMode } from "./lib/authMode";
import { PORTAL, portal } from "./lib/portal";
import { ThemeToggle, useTheme } from "./lib/ui";
import AuthForm from "./components/AuthForm";
import AdminLayout from "./admin/AdminLayout";
import Overview from "./admin/Overview";
import Appointments from "./admin/Appointments";
import Doctors from "./admin/Doctors";
import AddDoctor from "./admin/AddDoctor";
import Patients from "./admin/Patients";
import Messages from "./admin/Messages";
import Admins from "./admin/Admins";
import HoursEditor from "./components/HoursEditor";

const Centered = ({ children }) => (
  <div className="centered">
    <div className="centered-theme"><ThemeToggle /></div>
    <div className="centered-inner animate-in">
      <div className="brand brand-lg">
        <img src="/favicon.svg" alt="" width="34" height="34" />
        <span>zeecare</span>
        <span className={`role-pill ${PORTAL}`}>{portal.pill}</span>
      </div>
      {children}
    </div>
  </div>
);

const Message = ({ title, children, actions }) => (
  <Centered>
    <div className="float gate-card">
      <h1>{title}</h1>
      <div className="muted">{children}</div>
      {actions && <div className="gate-actions">{actions}</div>}
    </div>
  </Centered>
);

const SignInScreen = () =>
  authMode === "local" ? (
    <Centered>
      <div className="portal-intro">
        <h1>{portal.heading}</h1>
        <p>{portal.blurb}</p>
      </div>
      <AuthForm mode="sign-in" demo={portal.demo} submitLabel={`Sign in to ${portal.name.toLowerCase()}`} />
    </Centered>
  ) : (
    <Centered>
      <SignIn routing="path" path="/sign-in" forceRedirectUrl="/" />
    </Centered>
  );

const Gate = () => {
  const { status, error, signOut, retry } = useAdmin();

  if (status === "unconfigured") {
    return (
      <Message title="Sign-in isn't configured">
        Set <code>VITE_CLERK_PUBLISHABLE_KEY</code> in <code>dashboard/.env</code> (or use <code>VITE_AUTH_MODE=local</code>)
        and restart the dev server.
      </Message>
    );
  }

  if (status === "loading") {
    return (
      <Centered>
        <div className="spinner" aria-label="Loading" />
      </Centered>
    );
  }

  if (status === "signed-out") {
    return (
      <Routes>
        <Route path="/sign-in/*" element={<SignInScreen />} />
        <Route path="*" element={<Navigate to="/sign-in" replace />} />
      </Routes>
    );
  }

  if (status === "forbidden" || status === "error") {
    return (
      <Message
        title={status === "forbidden" ? "No access" : "Couldn't load your account"}
        actions={
          <>
            {status === "error" && (
              <button className="btn btn-primary" onClick={() => (retry ? retry() : window.location.reload())}>Try again</button>
            )}
            <button className="btn btn-ghost" onClick={() => signOut()}>Sign out</button>
          </>
        }
      >
        {status === "forbidden"
          ? `This account can't use the ${portal.name.toLowerCase()}.`
          : error}
      </Message>
    );
  }

  if (status !== portal.role) {
    return (
      <Message title="No access" actions={<button className="btn btn-ghost" onClick={() => signOut()}>Sign out</button>}>
        This account can't use the {portal.name.toLowerCase()}.
      </Message>
    );
  }

  return (
    <Routes>
      <Route path="/admin" element={<AdminLayout />}>
        <Route index element={<Overview />} />
        <Route path="appointments" element={<Appointments />} />
        <Route path="doctors" element={<Doctors />} />
        <Route path="doctors/new" element={<AddDoctor />} />
        <Route path="doctors/:id/hours" element={<HoursEditor />} />
        <Route path="patients" element={<Patients />} />
        <Route path="messages" element={<Messages />} />
        <Route path="admins" element={<Admins />} />
        <Route path="*" element={<Navigate to="/admin" replace />} />
      </Route>
      <Route path="*" element={<Navigate to="/admin" replace />} />
    </Routes>
  );
};

const App = () => {
  const [theme] = useTheme();
  return (
    <>
      <Gate />
      <Toaster position="bottom-right" theme={theme} />
    </>
  );
};

export default App;
