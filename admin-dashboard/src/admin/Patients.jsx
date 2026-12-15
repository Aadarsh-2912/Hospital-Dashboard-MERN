import { useMemo, useState } from "react";
import { toast } from "sonner";
import { KeyRound, Search, Users } from "lucide-react";
import { api, errorMessage } from "../lib/api";
import { authMode } from "../lib/authMode";
import { useFetch } from "../lib/useFetch";
import { formatDate, fullName, initials } from "../lib/format";
import { Empty, ErrorBox, PageHeader, TableSkeleton } from "../components/ui";
import CredentialsModal from "../components/CredentialsModal";

const Patients = () => {
  const { data, error, loading, reload } = useFetch("/patients", (d) => d.patients);
  const [query, setQuery] = useState("");
  const [creds, setCreds] = useState(null);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (data || []).filter((p) => !q || `${fullName(p)} ${p.email} ${p.phone || ""}`.toLowerCase().includes(q));
  }, [data, query]);

  const resetPassword = async (p) => {
    if (!window.confirm(`Reset the password for ${fullName(p)}?`)) return;
    try {
      const { data: res } = await api.post(`/users/${p.id}/reset-password`, {});
      setCreds({ email: p.email, password: res.temporaryPassword });
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  return (
    <>
      <PageHeader title="Patients" description="Everyone who has created a patient account." />

      <div className="toolbar">
        <p className="muted small">{data ? `${data.length} patient${data.length === 1 ? "" : "s"}` : ""}</p>
        <label className="search">
          <Search size={16} />
          <input type="search" placeholder="Search name, email, phone" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search patients" />
        </label>
      </div>

      {loading && !data ? (
        <TableSkeleton />
      ) : error ? (
        <ErrorBox message={error} onRetry={reload} />
      ) : rows.length === 0 ? (
        <Empty icon={Users} title={query ? "No matching patients" : "No patients yet"}>
          {query ? "Try a different search." : "Patients appear here after they sign up on the website."}
        </Empty>
      ) : (
        <div className="card table-scroll">
          <table className="table">
            <thead>
              <tr>
                <th>Patient</th>
                <th>Contact</th>
                <th>Appointments</th>
                <th>Last booking</th>
                <th>Joined</th>
                {authMode === "local" && <th aria-label="Actions" />}
              </tr>
            </thead>
            <tbody>
              {rows.map((p) => (
                <tr key={p.id}>
                  <td>
                    <div className="person">
                      <span className="avatar" aria-hidden="true">{initials(p)}</span>
                      <span className="strong">{fullName(p)}</span>
                    </div>
                  </td>
                  <td>
                    <a href={`mailto:${p.email}`} className="plain-link">{p.email}</a>
                    <span className="sub">{p.phone || "No phone saved"}</span>
                  </td>
                  <td>{p.appointmentCount}</td>
                  <td className="nowrap">{formatDate(p.lastAppointmentAt)}</td>
                  <td className="nowrap">{formatDate(p.createdAt)}</td>
                  {authMode === "local" && (
                    <td className="actions">
                      <button className="icon-btn" onClick={() => resetPassword(p)} aria-label={`Reset password for ${fullName(p)}`} title="Reset password">
                        <KeyRound size={16} />
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {creds && <CredentialsModal title="Password reset" email={creds.email} password={creds.password} onClose={() => setCreds(null)} />}
    </>
  );
};

export default Patients;
