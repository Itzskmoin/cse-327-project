// src/pages/RiderDashboard.jsx
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../services/api";

const ORANGE = "#ff7a00";

function Card({ title, children, right }) {
  return (
    <div style={{
      background: "#fff",
      borderRadius: 16,
      padding: 16,
      boxShadow: "0 2px 10px rgba(0,0,0,0.06)",
      marginBottom: 14
    }}>
      <div style={{display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom: 10}}>
        <h3 style={{margin:0, fontSize:16, color:"#111"}}>{title}</h3>
        {right}
      </div>
      {children}
    </div>
  );
}

function SmallBtn({ children, onClick, disabled, variant="primary" }) {
  const bg = variant === "primary" ? ORANGE : "#f0f0f0";
  const color = variant === "primary" ? "#fff" : "#222";
  return (
    <button
      disabled={disabled}
      onClick={onClick}
      style={{
        padding: "10px 12px",
        border: "none",
        borderRadius: 10,
        background: disabled ? "#ddd" : bg,
        color,
        cursor: disabled ? "not-allowed" : "pointer",
        fontWeight: 700,
        fontSize: 13,
      }}
    >
      {children}
    </button>
  );
}

export default function RiderDashboard() {
  const navigate = useNavigate();

  const [me, setMe] = useState(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");

  const [available, setAvailable] = useState([]);
  const [history, setHistory] = useState([]);
  const [earnings, setEarnings] = useState({ total_earned: 0, trips_completed: 0 });

  const [isOnline, setIsOnline] = useState(false);
  const [loc, setLoc] = useState({ lat: "", lng: "" });

  const userFromStorage = useMemo(() => {
    try { return JSON.parse(localStorage.getItem("user") || "null"); } catch { return null; }
  }, []);

  const logout = () => {
    localStorage.removeItem("accessToken");
    localStorage.removeItem("refreshToken");
    localStorage.removeItem("user");
    navigate("/login");
  };

  const safeLoad = async () => {
    setLoading(true);
    setErr("");
    try {
      const [profileRes, availRes, histRes, earnRes] = await Promise.all([
        api.get("rider/profile/"),
        api.get("rider/orders/available/"),
        api.get("rider/orders/history/"),
        api.get("rider/earnings/"),
      ]);

      setMe(profileRes.data);
      setAvailable(availRes.data || []);
      setHistory(histRes.data || []);
      setEarnings(earnRes.data || { total_earned: 0, trips_completed: 0 });

      // rider availability is stored on user.is_online; keep UI synced if present
      const online = profileRes.data?.is_online ?? userFromStorage?.is_online ?? false;
      setIsOnline(Boolean(online));
    } catch (e) {
      setErr(e.response?.data?.error || e.response?.data?.detail || "Failed to load rider dashboard.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // Basic guard: if not logged in -> login
    const token = localStorage.getItem("accessToken");
    if (!token) {
      navigate("/login");
      return;
    }
    safeLoad();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const toggleOnline = async () => {
    try {
      const next = !isOnline;
      setIsOnline(next);
      await api.post("rider/availability/", { is_online: next });
    } catch (e) {
      setIsOnline((v) => !v);
      setErr(e.response?.data?.detail || "Could not update availability.");
    }
  };

  const updateLocation = async () => {
    setErr("");
    try {
      const lat = parseFloat(loc.lat);
      const lng = parseFloat(loc.lng);
      if (Number.isNaN(lat) || Number.isNaN(lng)) {
        setErr("Please enter valid latitude & longitude.");
        return;
      }
      await api.post("rider/location/", { lat, lng });
    } catch (e) {
      setErr(e.response?.data?.detail || "Could not update location.");
    }
  };

  const acceptOrder = async (orderId) => {
    setErr("");
    try {
      await api.post(`rider/orders/available/${orderId}/accept/`);
      await safeLoad();
    } catch (e) {
      setErr(e.response?.data?.detail || "Could not accept order.");
    }
  };

  const wrap = {
    width: "100vw",
    minHeight: "100vh",
    background: "#f3f3f3",
    display: "flex",
    justifyContent: "center",
    padding: "24px 12px",
    fontFamily:
      '-apple-system, BlinkMacSystemFont, "SF Pro Text", system-ui, sans-serif',
  };

  return (
    <div style={wrap}>
      <div style={{ width: "100%", maxWidth: 720 }}>
        <div style={{display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom: 14}}>
          <div>
            <div style={{fontSize:12, color:"#666"}}>Rider</div>
            <div style={{fontSize:22, fontWeight:900, color:"#111"}}>
              {me?.first_name ? `${me.first_name}'s Dashboard` : "Rider Dashboard"}
            </div>
            <div style={{fontSize:13, color:"#666", marginTop: 2}}>
              {me?.email || userFromStorage?.email || ""}
            </div>
          </div>
          <div style={{display:"flex", gap:10}}>
            <SmallBtn variant="secondary" onClick={() => navigate("/home")}>Go Home</SmallBtn>
            <SmallBtn onClick={logout}>Logout</SmallBtn>
          </div>
        </div>

        {err && (
          <div style={{
            background:"#fff",
            borderRadius: 14,
            padding: 12,
            border: "1px solid rgba(255,0,0,0.15)",
            marginBottom: 14,
            color:"#b00020",
            fontWeight: 700
          }}>
            {err}
          </div>
        )}

        <Card
          title="Status"
          right={<SmallBtn variant="secondary" onClick={safeLoad} disabled={loading}>Refresh</SmallBtn>}
        >
          <div style={{display:"flex", gap:12, flexWrap:"wrap", alignItems:"center"}}>
            <div style={{
              padding:"10px 12px",
              borderRadius: 12,
              background: isOnline ? "rgba(0,200,0,0.10)" : "rgba(0,0,0,0.06)",
              color: isOnline ? "#0a7a0a" : "#333",
              fontWeight: 900,
              fontSize: 13
            }}>
              {isOnline ? "🟢 Online" : "⚪ Offline"}
            </div>
            <SmallBtn onClick={toggleOnline}>
              {isOnline ? "Go Offline" : "Go Online"}
            </SmallBtn>
            <div style={{marginLeft:"auto", color:"#666", fontSize:13}}>
              {loading ? "Loading..." : "Ready"}
            </div>
          </div>

          <div style={{display:"flex", gap:10, flexWrap:"wrap", marginTop: 12}}>
            <input
              value={loc.lat}
              onChange={(e) => setLoc((p) => ({...p, lat: e.target.value}))}
              placeholder="Lat"
              style={{
                flex:"1 1 160px",
                padding:"10px 12px",
                borderRadius: 10,
                border: "1px solid #e6e6e6"
              }}
            />
            <input
              value={loc.lng}
              onChange={(e) => setLoc((p) => ({...p, lng: e.target.value}))}
              placeholder="Lng"
              style={{
                flex:"1 1 160px",
                padding:"10px 12px",
                borderRadius: 10,
                border: "1px solid #e6e6e6"
              }}
            />
            <SmallBtn variant="secondary" onClick={updateLocation}>Update Location</SmallBtn>
          </div>

          <div style={{display:"flex", gap:10, flexWrap:"wrap", marginTop: 12}}>
            <div style={{flex:"1 1 180px", background:"#fafafa", borderRadius: 12, padding: 12}}>
              <div style={{fontSize:12, color:"#666"}}>Total Earned</div>
              <div style={{fontSize:18, fontWeight:900, color:"#111"}}>৳{earnings.total_earned ?? 0}</div>
            </div>
            <div style={{flex:"1 1 180px", background:"#fafafa", borderRadius: 12, padding: 12}}>
              <div style={{fontSize:12, color:"#666"}}>Trips Completed</div>
              <div style={{fontSize:18, fontWeight:900, color:"#111"}}>{earnings.trips_completed ?? 0}</div>
            </div>
          </div>
        </Card>

        <Card title={`Available Orders (${available.length})`}>
          {available.length === 0 ? (
            <div style={{color:"#666"}}>No orders are ready for pickup right now.</div>
          ) : (
            <div style={{display:"grid", gap:10}}>
              {available.map((o) => (
                <div key={o.id} style={{
                  border:"1px solid #eee",
                  borderRadius: 14,
                  padding: 12,
                  background:"#fff"
                }}>
                  <div style={{display:"flex", justifyContent:"space-between", gap:10, flexWrap:"wrap"}}>
                    <div style={{fontWeight:900, color:"#111"}}>Order #{o.id}</div>
                    <div style={{fontSize:12, fontWeight:900, color:"#666"}}>{o.status}</div>
                  </div>
                  <div style={{fontSize:13, color:"#666", marginTop:6}}>
                    Restaurant ID: <b>{o.restaurant}</b> · Customer ID: <b>{o.user}</b>
                  </div>
                  <div style={{fontSize:13, color:"#666", marginTop:4}}>
                    Total: <b>৳{o.total}</b> · Payment: <b>{o.payment_method}</b>
                  </div>
                  <div style={{display:"flex", justifyContent:"flex-end", marginTop:10}}>
                    <SmallBtn onClick={() => acceptOrder(o.id)}>Accept</SmallBtn>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card title={`My Order History (${history.length})`}>
          {history.length === 0 ? (
            <div style={{color:"#666"}}>No assigned orders yet.</div>
          ) : (
            <div style={{display:"grid", gap:10}}>
              {history.slice(0, 10).map((o) => (
                <div key={o.id} style={{
                  border:"1px solid #eee",
                  borderRadius: 14,
                  padding: 12,
                  background:"#fff"
                }}>
                  <div style={{display:"flex", justifyContent:"space-between", gap:10, flexWrap:"wrap"}}>
                    <div style={{fontWeight:900, color:"#111"}}>Order #{o.id}</div>
                    <div style={{fontSize:12, fontWeight:900, color:"#666"}}>{o.status}</div>
                  </div>
                  <div style={{fontSize:13, color:"#666", marginTop:6}}>
                    Total: <b>৳{o.total}</b> · Restaurant ID: <b>{o.restaurant}</b>
                  </div>
                </div>
              ))}
              {history.length > 10 && <div style={{color:"#666", fontSize:13}}>Showing latest 10 orders.</div>}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
