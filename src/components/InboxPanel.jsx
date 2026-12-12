import React, { useState } from "react";
import {
  Mail,
  Lightbulb,
  ArrowUpRight,
  Copy,
  Check,
  Trash2,
  MessageSquare,
} from "lucide-react";
import {
  api,
  useApp,
  Modal,
  Button,
  Field,
  FormError,
  EmptyState,
  date,
  copyText,
} from "../lib";

function MessageDetail({ message, onClose, onSave }) {
  const { toast } = useApp();
  const [status, setStatus] = useState(message.status),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [confirmDelete, setConfirmDelete] = useState(false);
  const save = async () => {
    setBusy(true);
    setError("");
    try {
      await api("/api/admin/inbox/" + message.id, {
        method: "PATCH",
        body: { status },
      });
      toast("Message status updated.");
      onSave();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };
  const remove = async () => {
    setBusy(true);
    setError("");
    try {
      await api("/api/admin/inbox/" + message.id, { method: "DELETE" });
      toast("Message deleted.");
      onSave();
      onClose();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <Modal title="Read studio message" onClose={onClose} wide>
      <span className="inbox-kind">
        {message.kind === "contact" ? (
          <Mail size={16} />
        ) : (
          <Lightbulb size={16} />
        )}{" "}
        {message.kind === "contact" ? "Contact message" : "Reflection"}
      </span>
      <h2>{message.subject || message.category}</h2>
      <div className="inbox-message-meta">
        <div>
          <span>From</span>
          {message.name || "Anonymous reflection"}
        </div>
        <div>
          <span>Reference</span>
          {message.reference}
        </div>
        <div>
          <span>Email</span>
          {message.email || "Not provided"}
          {message.email && (
            <button
              className="icon-button"
              aria-label="Copy sender email"
              onClick={async () => {
                try {
                  await copyText(message.email);
                  toast("Email address copied.");
                } catch (e) {
                  toast(e.message, "error");
                }
              }}
            >
              <Copy size={13} />
            </button>
          )}
        </div>
        <div>
          <span>Received</span>
          {date(message.created_at, true)}
        </div>
      </div>
      <div className="inbox-message-body">{message.message}</div>
      <p className="small muted">
        Private studio record. This page does not send emails.
      </p>
      <FormError error={error} />
      <div className="inbox-message-actions">
        <select
          aria-label="Message status"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
        >
          <option value="new">New</option>
          <option value="reviewed">Reviewed</option>
          <option value="archived">Archived</option>
        </select>
        <Button onClick={save} loading={busy}>
          <Check size={16} />
          Save status
        </Button>
        <button className="text-button" onClick={() => setConfirmDelete(true)}>
          <Trash2 size={14} />
          Delete message
        </button>
      </div>
      {confirmDelete && (
        <div className="error-box" role="alert">
          <p>
            This permanently deletes this message and its contact details from
            the inbox.
          </p>
          <div className="inbox-message-actions">
            <Button className="button-danger" onClick={remove} loading={busy}>
              Delete permanently
            </Button>
            <button
              className="text-button"
              onClick={() => setConfirmDelete(false)}
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </Modal>
  );
}
export function InboxPanel({ data, reload }) {
  const [kind, setKind] = useState("all"),
    [status, setStatus] = useState("all"),
    [search, setSearch] = useState(""),
    [selected, setSelected] = useState(null);
  const messages = (data?.messages || []).filter(
    (m) =>
      (kind === "all" || m.kind === kind) &&
      (status === "all" || m.status === status) &&
      [m.name, m.email, m.message, m.reference, m.subject, m.category]
        .join(" ")
        .toLowerCase()
        .includes(search.toLowerCase()),
  );
  return (
    <>
      <div className="inbox-toolbar">
        <select
          aria-label="Filter message type"
          value={kind}
          onChange={(e) => setKind(e.target.value)}
        >
          <option value="all">All messages</option>
          <option value="contact">Contact</option>
          <option value="reflection">Reflections</option>
        </select>
        <select
          aria-label="Filter message status"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
        >
          <option value="all">All statuses</option>
          <option value="new">New</option>
          <option value="reviewed">Reviewed</option>
          <option value="archived">Archived</option>
        </select>
        <div className="search-input">
          <input
            aria-label="Search studio inbox"
            placeholder="Search the inbox…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <span className="small muted">{messages.length} messages</span>
      </div>
      <section className="workspace-card">
        {messages.length ? (
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Message</th>
                  <th>From</th>
                  <th>Received</th>
                  <th>Status</th>
                  <th>Read</th>
                </tr>
              </thead>
              <tbody>
                {messages.map((m) => (
                  <tr key={m.id}>
                    <td>
                      <span className="inbox-kind">
                        {m.kind === "contact" ? (
                          <Mail size={13} />
                        ) : (
                          <Lightbulb size={13} />
                        )}{" "}
                        {m.kind === "contact" ? "Contact" : "Reflection"} ·{" "}
                        {m.reference}
                      </span>
                      <strong className="inbox-message-title">
                        {m.subject || m.category}
                      </strong>
                      <div className="inbox-message-preview">{m.message}</div>
                    </td>
                    <td>
                      {m.name || "Anonymous"}
                      <small>{m.email || "No email shared"}</small>
                    </td>
                    <td>{date(m.created_at, true)}</td>
                    <td>
                      <span className={"status status-" + m.status}>
                        {m.status}
                      </span>
                    </td>
                    <td>
                      <button
                        className="icon-button"
                        aria-label={"Read message " + m.reference}
                        onClick={() => setSelected(m)}
                      >
                        <ArrowUpRight size={18} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState
            icon={<MessageSquare size={28} />}
            title="A place for the next conversation."
            text="Contact messages and Reflection ideas will appear here. Only studio administrators can access them."
          />
        )}
      </section>
      {selected && (
        <MessageDetail
          message={selected}
          onClose={() => setSelected(null)}
          onSave={reload}
        />
      )}
    </>
  );
}
