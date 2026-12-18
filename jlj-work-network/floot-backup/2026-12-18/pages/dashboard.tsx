import React, { useEffect, useState } from "react";
import { uploadFile } from "@floot/upload";
import { Link } from "react-router";
import { useAuth } from "../helpers/useAuth";
import { Button } from "../components/Button";
import { useRealtimeChannel } from "../components/FlootRealtimeProvider";
import { channels } from "../helpers/realtimeChannels";
import { disablePush, enablePush, listenToPush, onPushEnabledChange, setBadgeCount } from "../helpers/pushClient";
import styles from "./dashboard.module.css";

type Job = { id: string; title: string; description: string; workArea: string; payAmount: string; payBasis: string; durationText: string; scheduleText: string; status: string; paymentStatus: string; moderationStatus: string; createdAt: string };
type Application = { id: string; title: string; companyName: string; workArea: string; status: string; createdAt: string };
type CandidateApplication = { id: string; title: string; displayName: string; skills: string[]; status: string; message: string; createdAt: string };
type Booking = { id: string; dealCode: string; status: string; agreedPay: string; currency: string; employerUserId: string; workerUserId: string; arrivalVerifiedAt?: string | null; title: string; workArea: string; companyName: string };
type Message = { id: string; senderUserId: string; body: string; createdAt: string; attachmentName?: string | null; attachmentUrl?: string | null };
type Ticket = { id: string; ticketCode: string; category: string; subject: string; status: string; priority: string; createdAt: string };
type WorkerProfile = { displayName: string; skills: string[]; availability: string; preferredArea: string; radiusKm: number; locationLat: number | null; locationLng: number | null; avatarUrl?: string | null };
type Notification = { id: string; notificationType: string; title: string; body: string; targetPath: string; readAt: string | null; createdAt: string };
type SavedJob = { id: string; title: string; companyName: string; workArea: string; payAmount: string; payBasis: string; status: string };

export default function DashboardPage() {
  const { authState, logout } = useAuth();
  const [jobs, setJobs] = useState<Job[]>([]);
  const [applications, setApplications] = useState<Application[]>([]);
  const [candidates, setCandidates] = useState<CandidateApplication[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [selectedBooking, setSelectedBooking] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [messageDraft, setMessageDraft] = useState("");
  const [messageFile, setMessageFile] = useState<File | null>(null);
  const [ticketForm, setTicketForm] = useState({ category: "technical", subject: "", description: "" });
  const [profile, setProfile] = useState<WorkerProfile>({ displayName: "", skills: [], availability: "Available", preferredArea: "", radiusKm: 5, locationLat: null, locationLng: null });
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [savedJobs, setSavedJobs] = useState<SavedJob[]>([]);
  const [language, setLanguage] = useState("hi");
  const [pushEnabled, setPushEnabled] = useState(false);
  const [soundAlerts, setSoundAlerts] = useState(false);
  const [reviewForm, setReviewForm] = useState<{ bookingId: string; rating: number; comment: string } | null>(null);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  useRealtimeChannel(selectedBooking ? channels.room(selectedBooking) : null, (event: any) => {
    if (event?.type !== "message" || !event.message) return;
    if (event.message.attachmentStorageFilename && selectedBooking) {
      fetch(`/_api/messages?bookingId=${encodeURIComponent(selectedBooking)}`, { credentials: "include" }).then(r => r.json()).then(j => setMessages(j.messages || [])).catch(() => undefined);
      return;
    }
    setMessages((current) => current.some((m) => m.id === event.message.id) ? current : [...current, event.message]);
  });
  const currentUserId = authState.type === "authenticated" ? String(authState.user.id) : "";
  useRealtimeChannel(currentUserId ? channels.user(currentUserId) : null, (event: any) => {
    if (event?.type !== "notification" || !event.notification) return;
    setNotifications((current) => { const next = current.some((n) => n.id === event.notification.id) ? current : [event.notification, ...current].slice(0, 50); void setBadgeCount(next.filter((n) => !n.readAt).length); return next; });
  });
  useEffect(() => {
    setLanguage(localStorage.getItem("jlj-language") || "hi");
    setSoundAlerts(localStorage.getItem("jlj-sound-alerts") === "1");
    fetch("/_api/saved-jobs", { credentials: "include" }).then(r => r.json()).then(j => setSavedJobs(j.saved || [])).catch(() => undefined);
    if (localStorage.getItem("floot-push-opt-in") === "1") setPushEnabled(true);
    const offState = onPushEnabledChange(setPushEnabled);
    const offPush = listenToPush();
    const onPush = (event: Event) => {
      const payload = (event as CustomEvent<{ title?: string }>).detail;
      if (payload?.title) setNotice(payload.title);
      if (payload?.title && localStorage.getItem("jlj-sound-alerts") === "1") {
        try {
          const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
          if (AudioContextClass) {
            const context = new AudioContextClass();
            const oscillator = context.createOscillator();
            const gain = context.createGain();
            oscillator.type = "sine";
            oscillator.frequency.value = 880;
            gain.gain.setValueAtTime(0.0001, context.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.12, context.currentTime + 0.025);
            gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + 0.22);
            oscillator.connect(gain); gain.connect(context.destination);
            oscillator.start(); oscillator.stop(context.currentTime + 0.23);
            oscillator.onended = () => { void context.close(); };
          }
        } catch { /* Sound is best-effort and never blocks notifications. */ }
      }
    };
    window.addEventListener("jlj-push-message", onPush);
    return () => { offState(); offPush(); window.removeEventListener("jlj-push-message", onPush); };
  }, []);
  const manageJob = async (jobId: string, action: "pause" | "reopen") => {
    const r = await fetch("/_api/jobs/manage", { method: "POST", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ jobId, action }) });
    const j = await r.json(); setNotice(r.ok ? `Job ${j.job.status}.` : j.error || "Job update failed.");
    if (r.ok) { const refreshed = await fetch("/_api/jobs/mine", { credentials: "include" }); const data = await refreshed.json(); setJobs(data.jobs || []); }
  };
  const editJob = async (job: Job) => { const title = window.prompt("Edit job title:", job.title); if (!title || title.trim().length < 3) return; const description = window.prompt("Edit full work description:", job.description); if (!description || description.trim().length < 20) return; const workArea = window.prompt("Edit work area:", job.workArea); if (!workArea || workArea.trim().length < 2) return; const payText = window.prompt("Edit pay amount in rupees:", String(Number(job.payAmount))); if (!payText) return; const payAmount = Number(payText); if (!Number.isFinite(payAmount) || payAmount <= 0) { setNotice("Enter a valid pay amount."); return; } const payBasis = window.prompt("Pay basis: hour, day, month, project or fixed", job.payBasis); if (!payBasis || !["hour", "day", "month", "project", "fixed"].includes(payBasis)) { setNotice("Choose a valid pay basis."); return; } const durationText = window.prompt("Work duration:", job.durationText); if (!durationText || durationText.trim().length < 2) return; const scheduleText = window.prompt("Work schedule / date and time:", job.scheduleText); if (!scheduleText || scheduleText.trim().length < 2) return; const r = await fetch("/_api/jobs/manage", { method: "POST", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "update", jobId: job.id, title, description, workArea, payAmount, payBasis, durationText, scheduleText }) }); const j = await r.json(); setNotice(r.ok ? "Job details updated and sent back for admin review." : j.error || "Job edit failed."); if (r.ok) { const refreshed = await fetch("/_api/jobs/mine", { credentials: "include" }); const data = await refreshed.json(); setJobs(data.jobs || []); } };
  const removeSavedJob = async (jobId: string) => {
    const r = await fetch("/_api/saved-jobs", { method: "POST", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ jobId, action: "remove" }) });
    if (r.ok) setSavedJobs(current => current.filter(job => job.id !== jobId));
  };
  const setPreferredLanguage = (value: string) => { setLanguage(value); localStorage.setItem("jlj-language", value); setNotice("Language preference saved. Full regional translations are still being completed."); };
  useEffect(() => {
    Promise.all([fetch("/_api/jobs/mine", { credentials: "include" }), fetch("/_api/applications/mine", { credentials: "include" }), fetch("/_api/employer/applications", { credentials: "include" }), fetch("/_api/bookings", { credentials: "include" }), fetch("/_api/support", { credentials: "include" }), fetch("/_api/worker-profile", { credentials: "include" }), fetch("/_api/notifications", { credentials: "include" })])
      .then(async ([a, b, c, d, e, f, g]) => {
        const ja = await a.json(); const jb = await b.json(); const jc = await c.json(); const jd = await d.json(); const je = await e.json(); const jf = await f.json(); const jg = await g.json();
        if (!a.ok || !b.ok || !c.ok || !d.ok || !e.ok || !f.ok || !g.ok) throw new Error(ja.error || jb.error || jc.error || jd.error || je.error || jf.error || jg.error || "Could not load dashboard");
        setJobs(ja.jobs || []); setApplications(jb.applications || []); setCandidates(jc.applications || []); setBookings(jd.bookings || []); setTickets(je.tickets || []); setProfile(jf.profile); setNotifications(jg.notifications || []); void setBadgeCount(jg.unreadCount || 0);
      }).catch((e) => setError(e instanceof Error ? e.message : "Could not load dashboard"));
  }, []);
  const markNotificationRead = async (notificationId?: string) => {
    const r = await fetch("/_api/notifications", { method: "POST", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify(notificationId ? { notificationId } : {}) });
    if (r.ok) setNotifications((current) => { const next = current.map((n) => !notificationId || n.id === notificationId ? { ...n, readAt: new Date().toISOString() } : n); void setBadgeCount(next.filter((n) => !n.readAt).length); return next; });
  };
  const saveProfile = async (event: React.FormEvent) => {
    event.preventDefault();
    const r = await fetch("/_api/worker-profile", { method: "POST", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...profile, availability: profile.availability === "Busy" ? "Available" : profile.availability, skills: profile.skills }) });
    const j = await r.json(); setNotice(r.ok ? j.message : j.error || "Profile could not be saved."); if (r.ok) setProfile(j.profile);
  };
  const saveAvatar = async (file: File | null) => {
    if (!file) return;
    if (!/[.]?(jpg|jpeg|png|webp)$/i.test(file.name) || !["image/jpeg", "image/png", "image/webp"].includes(file.type)) { setNotice("Choose a JPG, PNG or WEBP photo."); return; }
    if (file.size > 3 * 1024 * 1024) { setNotice("Profile photo must be 3 MB or smaller."); return; }
    try {
      const uploaded = await uploadFile(file, { start: async (f) => {
        const response = await fetch("/_api/worker-avatar/start", { method: "POST", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: f.name, type: f.type, size: f.size }) });
        const target = await response.json(); if (!response.ok) throw new Error(target.error || "Photo upload could not start."); return target;
      } });
      const completion = uploaded.completed as { ok?: boolean; error?: { message?: string } } | undefined;
      if (completion && completion.ok === false) throw new Error(completion.error?.message || "Photo upload did not finish.");
      const response = await fetch("/_api/worker-avatar", { method: "POST", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ storageFilename: uploaded.target.storageFilename, url: uploaded.target.url }) });
      const result = await response.json(); if (!response.ok) throw new Error(result.error || "Photo could not be saved.");
      setProfile(current => ({ ...current, avatarUrl: result.avatarUrl })); setNotice(result.message || "Profile photo saved.");
    } catch (e) { setNotice(e instanceof Error ? e.message : "Profile photo upload failed."); }
  };
  const captureProfileLocation = () => {
    if (!navigator.geolocation) { setNotice("Location is not supported by this browser."); return; }
    navigator.geolocation.getCurrentPosition((position) => setProfile((current) => ({ ...current, locationLat: Number(position.coords.latitude.toFixed(2)), locationLng: Number(position.coords.longitude.toFixed(2)) })), () => setNotice("Could not get location. You can still enter your preferred area."), { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 });
  };
  const loadMessages = async (bookingId: string) => {
    setSelectedBooking(bookingId);
    const r = await fetch(`/_api/messages?bookingId=${encodeURIComponent(bookingId)}`, { credentials: "include" });
    const j = await r.json();
    if (!r.ok) { setNotice(j.error || "Could not load chat."); return; }
    setMessages(j.messages || []);
  };
  const bookingAction = async (action: "start" | "finish" | "confirm" | "cancel", bookingId: string) => {
    const r = await fetch("/_api/bookings", { method: "POST", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action, bookingId }) });
    const j = await r.json(); setNotice(r.ok ? `Deal ${j.booking?.dealCode || "updated"}: ${j.booking?.status || "saved"}.` : j.error || "Booking update failed.");
    if (r.ok) { const refreshed = await fetch("/_api/bookings", { credentials: "include" }); const data = await refreshed.json(); setBookings(data.bookings || []); }
  };
  const issueArrivalCode = async (bookingId: string) => {
    const r = await fetch("/_api/bookings", { method: "POST", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "issue_arrival_otp", bookingId }) });
    const j = await r.json();
    if (!r.ok) { setNotice(j.error || "Arrival code could not be generated."); return; }
    window.alert(`JLJ arrival code: ${j.code}\nShare it with the assigned worker only when they arrive. Valid for 24 hours.`);
  };
  const verifyArrival = async (bookingId: string) => {
    const code = window.prompt("Enter the 6-digit arrival code given by the employer:");
    if (!code) return;
    const r = await fetch("/_api/bookings", { method: "POST", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "verify_arrival", bookingId, code: code.trim() }) });
    const j = await r.json(); setNotice(r.ok ? j.message : j.error || "Arrival could not be verified.");
    if (r.ok) { const refreshed = await fetch("/_api/bookings", { credentials: "include" }); const data = await refreshed.json(); setBookings(data.bookings || []); }
  };
  const raiseDispute = async (bookingId: string) => { const reason = window.prompt("Describe the booking issue (at least 10 characters):"); if (!reason || reason.trim().length < 10) return; const r = await fetch("/_api/bookings", { method: "POST", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "dispute", bookingId, reason }) }); const j = await r.json(); setNotice(r.ok ? "Dispute submitted for review." : j.error || "Dispute could not be submitted."); if (r.ok) { const refreshed = await fetch("/_api/bookings", { credentials: "include" }); const data = await refreshed.json(); setBookings(data.bookings || []); } };
  const acceptApplication = async (applicationId: string) => {
    const r = await fetch("/_api/bookings", { method: "POST", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "accept", applicationId }) });
    const j = await r.json(); setNotice(r.ok ? `Deal ${j.booking.dealCode} confirmed.` : j.error || "Application could not be accepted.");
    if (r.ok) { const refreshed = await fetch("/_api/bookings", { credentials: "include" }); const data = await refreshed.json(); setBookings(data.bookings || []); }
  };
  const sendMessage = async (event: React.FormEvent) => {
    event.preventDefault(); if (!selectedBooking || (!messageDraft.trim() && !messageFile)) return;
    try {
      let attachmentStorageFilename: string | undefined;
      if (messageFile) {
        const uploaded = await uploadFile(messageFile, { start: async (file) => {
          const response = await fetch("/_api/uploads/start", { method: "POST", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: file.name, type: file.type, size: file.size }) });
          const target = await response.json();
          if (!response.ok) throw new Error(target.error || "File upload could not start.");
          return target;
        } });
        const completion = uploaded.completed as { ok?: boolean; error?: { message?: string } } | undefined;
        if (completion && completion.ok === false) throw new Error(completion.error?.message || "File upload did not finish.");
        attachmentStorageFilename = uploaded.target.storageFilename;
      }
      const r = await fetch("/_api/messages", { method: "POST", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ bookingId: selectedBooking, body: messageDraft, attachmentStorageFilename }) });
      const j = await r.json(); if (!r.ok) throw new Error(j.error || "Message failed.");
      setMessageDraft(""); setMessageFile(null); await loadMessages(selectedBooking);
    } catch (e) { setNotice(e instanceof Error ? e.message : "Message failed."); }
  };
  const createTicket = async (event: React.FormEvent) => {
    event.preventDefault();
    const r = await fetch("/_api/support", { method: "POST", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify(ticketForm) });
    const j = await r.json(); setNotice(r.ok ? `Support ticket ${j.ticket.ticketCode} created.` : j.error || "Ticket could not be created.");
    if (r.ok) { setTicketForm({ category: "technical", subject: "", description: "" }); const refreshed = await fetch("/_api/support", { credentials: "include" }); const data = await refreshed.json(); setTickets(data.tickets || []); }
  };
  const submitReview = async (event: React.FormEvent) => {
    event.preventDefault(); if (!reviewForm) return;
    const r = await fetch("/_api/reviews", { method: "POST", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify(reviewForm) });
    const j = await r.json(); setNotice(r.ok ? "Review submitted for moderation." : j.error || "Review could not be saved."); if (r.ok) setReviewForm(null);
  };
  return <main className={styles.page}>
    <header className={styles.header}><Link to="/" className={styles.brand}>JLJ<span>.</span></Link><div><Link to="/wallet">Wallet</Link><label>Language <select aria-label="Language" value={language} onChange={e => setPreferredLanguage(e.target.value)}><option value="hi">हिन्दी</option><option value="en">English</option><option value="bn">বাংলা</option><option value="mr">मराठी</option><option value="ta">தமிழ்</option><option value="te">తెలుగు</option><option value="gu">ગુજરાતી</option><option value="pa">ਪੰਜਾਬੀ</option><option value="ur">اردو</option></select></label><span>{authState.type === "authenticated" ? authState.user.displayName : "My dashboard"}</span><Button size="sm" variant="outline" onClick={() => logout()}>Sign out</Button></div></header>
    <section className={styles.intro}><span className={styles.kicker}>YOUR WORKSPACE</span><h1>Dashboard</h1><p>Apne job posts, applications, bookings, messages aur support requests yahan manage karein.</p><Link to="/">← Back to JLJ</Link></section>
    {(error || notice) && <p className={styles.notice}>{error || notice}</p>}
    <section className={styles.panel}><div className={styles.notificationHeading}><h2>Notifications</h2><span>{notifications.filter(n => !n.readAt).length} unread</span><Button size="sm" variant="outline" onClick={() => markNotificationRead()}>Mark all read</Button><Button size="sm" variant="outline" onClick={() => { const next = !soundAlerts; setSoundAlerts(next); localStorage.setItem("jlj-sound-alerts", next ? "1" : "0"); setNotice(next ? "In-app sound alerts enabled." : "In-app sound alerts disabled."); }}>{soundAlerts ? "Sound alert: ON" : "Turn on sound alert"}</Button><Button size="sm" onClick={() => (pushEnabled ? disablePush() : enablePush()).catch(e => setNotice(e instanceof Error ? e.message : "Push setup failed."))}>{pushEnabled ? "Turn off device alerts" : "Enable device alerts"}</Button></div>{notifications.length ? notifications.map(n => <article className={styles.item} key={n.id}><strong>{n.title}</strong><span>{n.body}</span><small>{new Date(n.createdAt).toLocaleString()} · {n.readAt ? "Read" : "Unread"}</small>{!n.readAt && <Button size="sm" variant="outline" onClick={() => markNotificationRead(n.id)}>Mark read</Button>}</article>) : <p>No notifications yet.</p>}<small>Sound alert works while JLJ is open. Background alerts use your phone/browser notification sound settings.</small></section>
    <div className={styles.grid}><section className={styles.panel}><h2>My job posts · Manage</h2>{jobs.length ? jobs.map(j => <article className={styles.item} key={j.id}><strong>{j.title}</strong><span>{j.workArea} · {j.status}</span><small>Prototype payment: none · Review: {j.moderationStatus}</small><div className={styles.actions}><Button size="sm" variant="outline" onClick={() => editJob(j)}>Edit</Button>{j.status === "open" && <Button size="sm" variant="outline" onClick={() => manageJob(j.id, "pause")}>Pause</Button>}{j.status === "paused" && <Button size="sm" onClick={() => manageJob(j.id, "reopen")}>Reopen</Button>}</div></article>) : <p>No job posts yet. New posts are reviewed by an admin before appearing to workers.</p>}</section>
    <section className={styles.panel}><h2>My applications</h2>{applications.length ? applications.map(a => <article className={styles.item} key={a.id}><strong>{a.title}</strong><span>{a.companyName} · {a.workArea}</span><small>Status: {a.status}</small></article>) : <p>No applications yet. Applications will appear here after an eligible account applies.</p>}</section>
    <section className={styles.panel}><h2>People interested in my jobs</h2>{candidates.length ? candidates.map(a => <article className={styles.item} key={a.id}><strong>{a.displayName} · {a.title}</strong><span>{(a.skills || []).join(", ") || "Skills not added yet"}</span>{a.message && <small>{a.message}</small>}<small>Status: {a.status}</small>{a.status === "pending" && <Button size="sm" onClick={() => acceptApplication(a.id)}>Accept & create Deal ID</Button>}</article>) : <p>When someone applies to your approved job, their application will appear here.</p>}</section></div>
    <section className={styles.panel} style={{ marginTop: 18 }}><h2>Worker profile & availability</h2><div className={styles.item}>{profile.avatarUrl ? <img src={profile.avatarUrl} alt="Profile photo" style={{ width: 88, height: 88, borderRadius: "50%", objectFit: "cover" }} /> : <span>Profile photo not added</span>}<label>Upload profile photo (JPG, PNG or WEBP · max 3 MB)<input type="file" accept="image/jpeg,image/png,image/webp" onChange={e => { void saveAvatar(e.target.files?.[0] || null); e.currentTarget.value = ""; }} /></label></div><form onSubmit={saveProfile} className={styles.supportForm}><input value={profile.skills.join(", ")} onChange={e => setProfile(v => ({ ...v, skills: e.target.value.split(",").map(s => s.trim()).filter(Boolean).slice(0, 20) }))} placeholder="Skills: delivery, cooking, packing" /><input value={profile.preferredArea} onChange={e => setProfile(v => ({ ...v, preferredArea: e.target.value }))} minLength={2} maxLength={120} placeholder="Preferred area / city" required /><select value={profile.radiusKm} onChange={e => setProfile(v => ({ ...v, radiusKm: Number(e.target.value) }))}>{[2,5,10,20,50].map(km => <option key={km} value={km}>{km} km work radius</option>)}</select><select value={profile.availability} disabled={profile.availability === "Busy"} onChange={e => setProfile(v => ({ ...v, availability: e.target.value }))}><option value="Available">Available</option><option value="Busy" disabled>Busy — active booking</option><option value="Offline">Offline</option></select><Button type="button" size="sm" variant="outline" onClick={captureProfileLocation}>{profile.locationLat !== null ? "Approximate location set ✓" : "Set approximate location"}</Button><Button type="submit" size="sm">Save worker profile</Button><small>Location is rounded to about 1 km precision. Availability automatically stays Busy while an active booking is in progress.</small></form></section>
    <section className={styles.panel} style={{ marginTop: 18 }}><h2>Confirmed Deals</h2>{bookings.length ? bookings.map(b => <article className={styles.item} key={b.id}><strong>{b.dealCode} · {b.title}</strong><span>{b.companyName} · {b.workArea} · ₹{Number(b.agreedPay).toLocaleString("en-IN")}</span><small>Status: {b.status} · Arrival: {b.arrivalVerifiedAt ? "verified" : "not yet verified"}</small><div className={styles.actions}><Button size="sm" variant="outline" onClick={() => loadMessages(b.id)}>Open chat</Button>{b.status === "confirmed" && String(b.employerUserId) === String(authState.type === "authenticated" ? authState.user.id : "") && !b.arrivalVerifiedAt && <Button size="sm" variant="outline" onClick={() => issueArrivalCode(b.id)}>Generate arrival code</Button>}{b.status === "confirmed" && String(b.workerUserId) === String(authState.type === "authenticated" ? authState.user.id : "") && !b.arrivalVerifiedAt && <Button size="sm" variant="outline" onClick={() => verifyArrival(b.id)}>Confirm arrival with code</Button>}{b.status === "confirmed" && String(b.workerUserId) === String(authState.type === "authenticated" ? authState.user.id : "") && b.arrivalVerifiedAt && <Button size="sm" onClick={() => bookingAction("start", b.id)}>Start work</Button>}{b.status === "in_progress" && String(b.workerUserId) === String(authState.type === "authenticated" ? authState.user.id : "") && <Button size="sm" onClick={() => bookingAction("finish", b.id)}>Mark finished</Button>}{b.status === "awaiting_employer_confirmation" && String(b.employerUserId) === String(authState.type === "authenticated" ? authState.user.id : "") && <Button size="sm" onClick={() => bookingAction("confirm", b.id)}>Confirm completion</Button>}{b.status === "confirmed" && <Button size="sm" variant="outline" onClick={() => bookingAction("cancel", b.id)}>Cancel</Button>}{["confirmed", "in_progress", "awaiting_employer_confirmation"].includes(b.status) && <Button size="sm" variant="outline" onClick={() => raiseDispute(b.id)}>Report issue / dispute</Button>}{b.status === "completed" && <Button size="sm" variant="outline" onClick={() => setReviewForm({ bookingId: b.id, rating: 5, comment: "" })}>Leave review</Button>}</div></article>) : <p>Accepted applications will become Deal ID bookings here.</p>}{reviewForm && <form onSubmit={submitReview} className={styles.supportForm}><h3>Review this completed deal</h3><select value={reviewForm.rating} onChange={e => setReviewForm(v => v ? { ...v, rating: Number(e.target.value) } : v)}>{[5,4,3,2,1].map(n => <option key={n} value={n}>{n} / 5</option>)}</select><textarea rows={3} maxLength={1000} placeholder="Share a fair, work-related review" value={reviewForm.comment} onChange={e => setReviewForm(v => v ? { ...v, comment: e.target.value } : v)} /><Button type="submit" size="sm">Submit review</Button></form>}</section>
    {selectedBooking && <section className={styles.panel} style={{ marginTop: 18 }}><h2>Booking chat</h2><p>Chat is available only to the two confirmed booking participants.</p><div className={styles.chatList}>{messages.map(m => <p className={styles.chatMessage} key={m.id}>{m.body}{m.attachmentUrl && <a href={m.attachmentUrl} target="_blank" rel="noreferrer">Open shared file: {m.attachmentName || "attachment"}</a>}<small>{new Date(m.createdAt).toLocaleString()}</small></p>)}</div><form onSubmit={sendMessage} className={styles.supportForm}><input value={messageDraft} onChange={e => setMessageDraft(e.target.value)} maxLength={2000} placeholder="Write a message…" /><label>Share photo / file (max 10 MB)<input type="file" accept="image/jpeg,image/png,image/webp,image/gif,application/pdf,text/plain,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" onChange={e => setMessageFile(e.target.files?.[0] || null)} /></label>{messageFile && <small>Selected: {messageFile.name}</small>}<Button type="submit" size="sm">Send message / file</Button></form></section>}
    <section className={styles.panel} style={{ marginTop: 18 }}><h2>Help & Support</h2><form onSubmit={createTicket} className={styles.supportForm}><select value={ticketForm.category} onChange={e => setTicketForm(v => ({ ...v, category: e.target.value }))}><option value="technical">Technical issue</option><option value="job">Job listing</option><option value="booking">Booking / Deal</option><option value="payment">Payment question</option><option value="complaint">Complaint</option><option value="appeal">Appeal a decision</option><option value="callback">Request a support callback</option><option value="safety">Safety concern</option><option value="fraud">Report suspicious activity</option><option value="account">Account</option><option value="other">Other</option></select><input value={ticketForm.subject} onChange={e => setTicketForm(v => ({ ...v, subject: e.target.value }))} minLength={3} maxLength={120} placeholder="Subject" required /><textarea value={ticketForm.description} onChange={e => setTicketForm(v => ({ ...v, description: e.target.value }))} minLength={10} maxLength={3000} rows={3} placeholder="Explain the issue" required /><Button type="submit" size="sm">Create support ticket</Button></form><h3>My support tickets</h3>{tickets.length ? tickets.map(t => <article className={styles.item} key={t.id}><strong>{t.ticketCode} · {t.subject}</strong><span>{t.category} · {t.status} · {t.priority}</span></article>) : <p>No support tickets yet.</p>}</section>
    <p className={styles.safety}>JLJ is designed for eligible adults only. Account approval is required before hiring or applying. No worker fee or deposit. Booking status does not move money; salary and JLJ fees are not processed by this dashboard.</p>
    <section className={styles.panel} style={{ marginTop: 18 }}><h2>Saved jobs</h2>{savedJobs.length ? savedJobs.map(job => <article className={styles.item} key={job.id}><strong>{job.title}</strong><span>{job.companyName} · {job.workArea}</span><small>₹{Number(job.payAmount).toLocaleString("en-IN")} / {job.payBasis} · {job.status}</small><Button size="sm" variant="outline" onClick={() => removeSavedJob(job.id)}>Remove saved job</Button></article>) : <p>Saved jobs will appear here when saved from work listings.</p>}</section>
  </main>;
}
