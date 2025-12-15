// src/pages/AdminDashboard.jsx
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
        fontWeight: 800,
        fontSize: 13,
      }}
    >
      {children}
    </button>
  );
}

export default function AdminDashboard() {
  const navigate = useNavigate();
  const [summary, setSummary] = useState(null);
  const [restaurants, setRestaurants] = useState([]);
  const [orders, setOrders] = useState([]);
  const [users, setUsers] = useState([]);
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(true);

  const me = useMemo(() => {
    try { return JSON.parse(localStorage.getItem("user") || "null"); } catch { return null; }
  }, []);

  const logout = () => {
    localStorage.removeItem("accessToken");
    localStorage.removeItem("refreshToken");
    localStorage.removeItem("user");
    navigate("/login");
  };

  const load = async () => {
    setLoading(true);
    setErr("");
    try {
      const [dashRes, restRes, orderRes, userRes] = await Promise.all([
        api.get("admin/dashboard/"),
        api.get("admin/restaurants/"),
        api.get("admin/orders/"),
        api.get("admin/users/"),
      ]);
      setSummary(dashRes.data);
      setRestaurants(restRes.data || []);
      setOrders(orderRes.data || []);
      setUsers(userRes.data || []);
    } catch (e) {
      setErr(e.response?.data?.error || e.response?.data?.detail || "Failed to load admin dashboard.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const token = localStorage.getItem("accessToken");
    if (!token) {
      navigate("/login");
      return;
    }
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const approveRestaurant = async (id) => {
    setErr("");
    try {
      await api.post(`admin/restaurants/${id}/approve/`);
      await load();
    } catch (e) {
      setErr(e.response?.data?.detail || "Could not approve restaurant.");
    }
  };

  const pendingRestaurants = restaurants.filter((r) => r && r.is_approved === false);
  const pendingOrders = orders.filter((o) => o && o.status === "pending");

  return (
    <div style={{
      width: "100vw",
      minHeight: "100vh",
      background: "#f3f3f3",
      display: "flex",
      justifyContent: "center",
      padding: "24px 12px",
      fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Text", system-ui, sans-serif'
    }}>
      <div style={{width:"100%", maxWidth: 900}}>
        <div style={{display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom: 14}}>
          <div>
            <div style={{fontSize:12, color:"#666"}}>Admin</div>
            <div style={{fontSize:24, fontWeight: 900, color:"#111"}}>Dashboard</div>
            <div style={{fontSize:13, color:"#666"}}>{me?.email || ""}</div>
          </div>
          <div style={{display:"flex", gap:10}}>
            <SmallBtn variant="secondary" onClick={() => navigate("/home")}>Go Home</SmallBtn>
            <SmallBtn variant="secondary" onClick={load} disabled={loading}>Refresh</SmallBtn>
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

        <Card title="Overview">
          <div style={{display:"grid", gridTemplateColumns:"repeat(auto-fit, minmax(180px, 1fr))", gap: 10}}>
            <div style={{background:"#fafafa", borderRadius: 14, padding: 14}}>
              <div style={{fontSize:12, color:"#666"}}>Revenue</div>
              <div style={{fontSize:18, fontWeight: 900}}>৳{summary?.revenue ?? 0}</div>
            </div>
            <div style={{background:"#fafafa", borderRadius: 14, padding: 14}}>
              <div style={{fontSize:12, color:"#666"}}>Orders</div>
              <div style={{fontSize:18, fontWeight: 900}}>{summary?.orders ?? orders.length}</div>
            </div>
            <div style={{background:"#fafafa", borderRadius: 14, padding: 14}}>
              <div style={{fontSize:12, color:"#666"}}>Users</div>
              <div style={{fontSize:18, fontWeight: 900}}>{users.length}</div>
            </div>
            <div style={{background:"#fafafa", borderRadius: 14, padding: 14}}>
              <div style={{fontSize:12, color:"#666"}}>Pending Restaurants</div>
              <div style={{fontSize:18, fontWeight: 900}}>{pendingRestaurants.length}</div>
            </div>
          </div>
        </Card>

        <Card title={`Restaurant Approvals (${pendingRestaurants.length})`}>
          {pendingRestaurants.length === 0 ? (
            <div style={{color:"#666"}}>No restaurants are waiting for approval.</div>
          ) : (
            <div style={{display:"grid", gap: 10}}>
              {pendingRestaurants.map((r) => (
                <div key={r.id} style={{background:"#fff", border:"1px solid #eee", borderRadius: 14, padding: 12}}>
                  <div style={{display:"flex", justifyContent:"space-between", gap:10, flexWrap:"wrap"}}>
                    <div style={{fontWeight: 900}}>{r.name}</div>
                    <div style={{fontSize: 12, fontWeight: 900, color:"#666"}}>Owner: {r.owner}</div>
                  </div>
                  <div style={{fontSize: 13, color:"#666", marginTop: 6}}>
                    Cuisine: <b>{r.cuisine || "—"}</b> · Address: <b>{r.address || "—"}</b>
                  </div>
                  <div style={{display:"flex", justifyContent:"flex-end", marginTop: 10}}>
                    <SmallBtn onClick={() => approveRestaurant(r.id)}>Approve</SmallBtn>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card title={`Pending Orders (${pendingOrders.length})`}>
          {pendingOrders.length === 0 ? (
            <div style={{color:"#666"}}>No pending orders.</div>
          ) : (
            <div style={{display:"grid", gap: 10}}>
              {pendingOrders.slice(0, 10).map((o) => (
                <div key={o.id} style={{background:"#fff", border:"1px solid #eee", borderRadius: 14, padding: 12}}>
                  <div style={{display:"flex", justifyContent:"space-between", gap:10, flexWrap:"wrap"}}>
                    <div style={{fontWeight: 900}}>Order #{o.id}</div>
                    <div style={{fontSize: 12, fontWeight: 900, color:"#666"}}>{o.status}</div>
                  </div>
                  <div style={{fontSize: 13, color:"#666", marginTop: 6}}>
                    Customer ID: <b>{o.user}</b> · Restaurant ID: <b>{o.restaurant}</b> · Total: <b>৳{o.total}</b>
                  </div>
                </div>
              ))}
              {pendingOrders.length > 10 && <div style={{color:"#666", fontSize:13}}>Showing latest 10 pending orders.</div>}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
