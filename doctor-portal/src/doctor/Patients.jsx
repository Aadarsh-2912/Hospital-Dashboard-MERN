import { useMemo, useState } from "react";
import { Search, Users } from "lucide-react";
import { useFetch } from "../lib/useFetch";
import { formatDate, fullName, initials } from "../lib/format";
import { formatDateTime } from "../lib/time";
import { Empty, ErrorBox, PageHeader, TableSkeleton } from "../components/ui";

const age = (dob) => {
  if (!dob) return null;
  const d = new Date(dob);
  const now = new Date();
  let a = now.getUTCFullYear() - d.getUTCFullYear();
  if (now.getUTCMonth() < d.getUTCMonth() || (now.getUTCMonth() === d.getUTCMonth() && now.getUTCDate() < d.getUTCDate())) a--;
  return a;
};

const sex = { MALE: "M", FEMALE: "F", OTHER: "Other" };

/** Everyone the signed-in doctor has an appointment with, with the latest visit note. */
const DoctorPatients = () => {
  const { data, error, loading, reload } = useFetch("/doctor/patients", (d) => d.patients);
  const [query, setQuery] = useState("");

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (data || []).filter((p) => !q || `${fullName(p)} ${p.email} ${p.phone}`.toLowerCase().includes(q));
  }, [data, query]);

  return (
    <>
      <PageHeader title="My patients" description="Patients you have seen or are booked to see." />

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
          {query ? "Try a different search." : "Patients appear here once they have a confirmed appointment with you."}
        </Empty>
      ) : (
        <div className="card table-scroll">
          <table className="table">
            <thead>
              <tr>
                <th>Patient</th>
                <th>Contact</th>
                <th>Visits</th>
                <th>Last seen</th>
                <th>Next visit</th>
                <th>Latest note</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((p) => (
                <tr key={p.patientId}>
                  <td>
                    <div className="person">
                      <span className="avatar" aria-hidden="true">{initials(p)}</span>
                      <div>
                        <span className="strong">{fullName(p)}</span>
                        <span className="sub">{[age(p.dob) != null && `${age(p.dob)} yrs`, sex[p.gender]].filter(Boolean).join(" · ")}</span>
                      </div>
                    </div>
                  </td>
                  <td>
                    <a href={`mailto:${p.email}`} className="plain-link">{p.email}</a>
                    <span className="sub">{p.phone}</span>
                  </td>
                  <td>{p.seenVisits} seen{p.visits > p.seenVisits ? ` · ${p.visits - p.seenVisits} upcoming` : ""}</td>
                  <td className="nowrap">{p.lastVisitAt ? formatDate(p.lastVisitAt) : "—"}</td>
                  <td className="nowrap">{p.nextVisitAt ? formatDateTime(p.nextVisitAt) : "—"}</td>
                  <td className="note-cell">{p.lastNote || <span className="sub">—</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
};

export default DoctorPatients;
