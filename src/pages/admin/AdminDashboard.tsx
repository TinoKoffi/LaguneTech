import { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowRight, Download } from 'lucide-react';
import { useStore } from '../../hooks/useStore';
import { downloadCsv, formatFcfa, formatShortDate, ORDER_STATUS_LABELS, PAYMENT_STATUS_LABELS } from '../../lib/format';
import { OrderStatus } from '../../types';

type PeriodKey = 'today' | '7d' | '30d' | '90d' | '365d' | 'all' | 'custom';

const PERIODS: Array<{ key: PeriodKey; label: string }> = [
  { key: 'today', label: 'Aujourd’hui' },
  { key: '7d', label: '7 jours' },
  { key: '30d', label: '30 jours' },
  { key: '90d', label: '3 mois' },
  { key: '365d', label: '12 mois' },
  { key: 'all', label: 'Tout' },
  { key: 'custom', label: 'Personnalisée' },
];

const PIE_COLORS = ['#1D4ED8', '#0F172A', '#15803D', '#B45309', '#0284C7', '#B91C1C', '#64748B'];

function toDateInputValue(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function AdminDashboard() {
  const { db, navigate, toast } = useStore();
  const [period, setPeriod] = useState<PeriodKey>('90d');
  const [customStart, setCustomStart] = useState<string>(() =>
    toDateInputValue(new Date(Date.now() - 30 * 86400000))
  );
  const [customEnd, setCustomEnd] = useState<string>(() => toDateInputValue(new Date()));

  const dateRange = useMemo(() => {
    const now = Date.now();
    switch (period) {
      case 'today': {
        const d = new Date();
        d.setHours(0, 0, 0, 0);
        return { startMs: d.getTime(), endMs: Infinity };
      }
      case '7d': return { startMs: now - 7 * 86400000, endMs: Infinity };
      case '30d': return { startMs: now - 30 * 86400000, endMs: Infinity };
      case '90d': return { startMs: now - 90 * 86400000, endMs: Infinity };
      case '365d': return { startMs: now - 365 * 86400000, endMs: Infinity };
      case 'all': return { startMs: 0, endMs: Infinity };
      case 'custom': {
        const startMs = customStart ? new Date(`${customStart}T00:00:00`).getTime() : 0;
        const endMs = customEnd ? new Date(`${customEnd}T23:59:59.999`).getTime() : Infinity;
        return { startMs, endMs };
      }
    }
  }, [period, customStart, customEnd]);

  const filteredOrders = useMemo(
    () =>
      db.orders.filter((o) => {
        const t = new Date(o.createdAt).getTime();
        return t >= dateRange.startMs && t <= dateRange.endMs;
      }),
    [db.orders, dateRange]
  );

  const metrics = useMemo(() => {
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const ordersToday = db.orders.filter((o) => new Date(o.createdAt).getTime() >= todayStart.getTime()).length;
    const pending = filteredOrders.filter((o) => o.status === 'pending_confirmation').length;
    const confirmed = filteredOrders.filter((o) => o.status === 'confirmed').length;
    const delivered = filteredOrders.filter((o) => o.status === 'delivered').length;
    const cancelled = filteredOrders.filter((o) => o.status === 'cancelled').length;

    // Strict COD Revenue: ONLY delivered AND cash payment confirmed
    const collectedRevenue = filteredOrders
      .filter((o) => o.status === 'delivered' && o.paymentStatus === 'paid_on_delivery')
      .reduce((sum, o) => sum + o.totalFcfa, 0);

    const pendingPaymentAmount = filteredOrders
      .filter((o) => o.paymentStatus === 'unpaid' && o.status !== 'cancelled' && o.status !== 'returned')
      .reduce((sum, o) => sum + o.totalFcfa, 0);

    const outOfStock = db.products.filter((p) => p.stockQuantity <= 0).length;
    const customerCount = db.users.filter((u) => u.role === 'customer').length;
    const activeSubscribers = db.newsletterSubscribers.filter((s) => s.status === 'active').length;

    return {
      totalOrders: filteredOrders.length,
      ordersToday,
      pending,
      confirmed,
      delivered,
      cancelled,
      totalProducts: db.products.length,
      outOfStock,
      customerCount,
      activeSubscribers,
      collectedRevenue,
      pendingPaymentAmount,
    };
  }, [db.orders, db.products, db.users, db.newsletterSubscribers, filteredOrders]);

  // Chart 1 & 2: Monthly evolution of orders and collected revenue
  const timeSeriesData = useMemo(() => {
    const map = new Map<string, { label: string; sortKey: string; orders: number; revenue: number }>();
    for (const o of filteredOrders) {
      const d = new Date(o.createdAt);
      const sortKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      const label = `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`;
      const entry = map.get(sortKey) ?? { label, sortKey, orders: 0, revenue: 0 };
      entry.orders += 1;
      if (o.status === 'delivered' && o.paymentStatus === 'paid_on_delivery') {
        entry.revenue += o.totalFcfa;
      }
      map.set(sortKey, entry);
    }
    return [...map.values()].sort((a, b) => a.sortKey.localeCompare(b.sortKey));
  }, [filteredOrders]);

  // Chart 3: Status distribution
  const statusData = useMemo(() => {
    const counts = new Map<OrderStatus, number>();
    for (const o of filteredOrders) {
      counts.set(o.status, (counts.get(o.status) ?? 0) + 1);
    }
    return [...counts.entries()].map(([status, value]) => ({
      name: ORDER_STATUS_LABELS[status],
      value,
    }));
  }, [filteredOrders]);

  // Chart 4: Top selling products
  const topProducts = useMemo(() => {
    const map = new Map<string, { name: string; revenue: number; qty: number }>();
    for (const o of filteredOrders) {
      if (o.status === 'cancelled' || o.status === 'returned') continue;
      for (const item of o.items) {
        const entry = map.get(item.productId) ?? {
          name: item.productName.length > 22 ? `${item.productName.slice(0, 22)}…` : item.productName,
          revenue: 0,
          qty: 0,
        };
        entry.qty += item.quantity;
        entry.revenue += item.totalPriceFcfa;
        map.set(item.productId, entry);
      }
    }
    return [...map.values()].sort((a, b) => b.revenue - a.revenue).slice(0, 5);
  }, [filteredOrders]);

  // Chart 5: Top categories
  const topCategories = useMemo(() => {
    const map = new Map<string, { name: string; revenue: number }>();
    for (const o of filteredOrders) {
      if (o.status === 'cancelled' || o.status === 'returned') continue;
      for (const item of o.items) {
        const prod = db.products.find((p) => p.id === item.productId);
        const cat = db.categories.find((c) => c.id === prod?.categoryId);
        const name = cat?.name ?? 'Autre';
        const entry = map.get(name) ?? { name, revenue: 0 };
        entry.revenue += item.totalPriceFcfa;
        map.set(name, entry);
      }
    }
    return [...map.values()].sort((a, b) => b.revenue - a.revenue);
  }, [filteredOrders, db.products, db.categories]);

  // Chart 6: New customers evolution
  const customerSeries = useMemo(() => {
    const customers = db.users
      .filter((u) => u.role === 'customer')
      .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
    let cumulative = 0;
    return customers.map((c) => {
      cumulative += 1;
      const d = new Date(c.createdAt);
      return {
        label: `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`,
        clients: cumulative,
      };
    });
  }, [db.users]);

  const pendingOrdersList = useMemo(
    () =>
      db.orders
        .filter((o) => o.status === 'pending_confirmation')
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        .slice(0, 5),
    [db.orders]
  );

  const lowStockList = useMemo(
    () =>
      db.products
        .filter((p) => p.stockQuantity <= p.lowStockThreshold)
        .sort((a, b) => a.stockQuantity - b.stockQuantity)
        .slice(0, 6),
    [db.products]
  );

  const exportPeriodReport = () => {
    downloadCsv(
      `rapport-ventes-lagunetech-${period}-${new Date().toISOString().slice(0, 10)}.csv`,
      ['N Commande', 'Date', 'Client', 'Commune', 'Sous-total FCFA', 'Livraison FCFA', 'Total FCFA', 'Paiement', 'Statut', 'CA encaisse'],
      filteredOrders.map((o) => {
        const isCollected = o.status === 'delivered' && o.paymentStatus === 'paid_on_delivery';
        return [
          o.orderNumber,
          formatShortDate(o.createdAt),
          o.customerName,
          o.commune,
          o.subtotalFcfa,
          o.deliveryFeeFcfa,
          o.totalFcfa,
          PAYMENT_STATUS_LABELS[o.paymentStatus],
          ORDER_STATUS_LABELS[o.status],
          isCollected ? o.totalFcfa : 0,
        ];
      })
    );
    toast('Rapport CSV de la période exporté.');
  };

  const kpis: Array<{ label: string; value: string; note?: string; tone?: string }> = [
    { label: 'Chiffre d’affaires encaissé', value: formatFcfa(metrics.collectedRevenue), note: 'Livrées & payées uniquement', tone: 'text-[#15803D]' },
    { label: 'En attente de paiement', value: formatFcfa(metrics.pendingPaymentAmount), note: 'Espèces restant à encaisser', tone: 'text-[#B45309]' },
    { label: 'Commandes (période)', value: String(metrics.totalOrders) },
    { label: 'Commandes du jour', value: String(metrics.ordersToday) },
    { label: 'En attente de confirmation', value: String(metrics.pending) },
    { label: 'Confirmées', value: String(metrics.confirmed) },
    { label: 'Livrées', value: String(metrics.delivered) },
    { label: 'Annulées', value: String(metrics.cancelled) },
    { label: 'Produits au catalogue', value: String(metrics.totalProducts) },
    { label: 'En rupture de stock', value: String(metrics.outOfStock), tone: metrics.outOfStock > 0 ? 'text-[#B91C1C]' : undefined },
    { label: 'Clients inscrits', value: String(metrics.customerCount) },
    { label: 'Abonnés newsletter actifs', value: String(metrics.activeSubscribers) },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#0F172A]">Tableau de bord</h1>
          <p className="text-sm text-[#64748B] mt-0.5">
            Indicateurs calculés sur les données réelles enregistrées (paiement espèces à la livraison).
          </p>
        </div>

        <div className="flex flex-col sm:items-end gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex flex-wrap gap-1 p-1 bg-white border border-[#E2E8F0] rounded-lg">
              {PERIODS.map((p) => (
                <button
                  key={p.key}
                  type="button"
                  onClick={() => setPeriod(p.key)}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer transition-colors whitespace-nowrap ${
                    period === p.key ? 'bg-[#0F172A] text-white' : 'text-[#475569] hover:text-[#0F172A]'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={exportPeriodReport}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#CBD5E1] bg-white hover:bg-[#F8FAFC] text-[#0F172A] text-xs font-medium cursor-pointer whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              CSV
            </button>
          </div>
          {period === 'custom' && (
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <label className="flex items-center gap-1.5 text-[#475569]">
                <span>Du</span>
                <input
                  type="date"
                  value={customStart}
                  onChange={(e) => setCustomStart(e.target.value)}
                  className="px-2.5 py-1.5 bg-white border border-[#CBD5E1] rounded-lg font-mono-num text-[#0F172A]"
                />
              </label>
              <label className="flex items-center gap-1.5 text-[#475569]">
                <span>au</span>
                <input
                  type="date"
                  value={customEnd}
                  onChange={(e) => setCustomEnd(e.target.value)}
                  className="px-2.5 py-1.5 bg-white border border-[#CBD5E1] rounded-lg font-mono-num text-[#0F172A]"
                />
              </label>
            </div>
          )}
        </div>
      </div>

      {/* 12 KPIs grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((k) => (
          <div key={k.label} className="bg-white border border-[#E2E8F0] rounded-[12px] p-5">
            <div className="text-xs text-[#64748B] mb-2">{k.label}</div>
            <div className={`text-xl font-mono-num font-bold ${k.tone || 'text-[#0F172A]'}`}>
              {k.value}
            </div>
            {k.note && <div className="text-[11px] text-[#64748B] mt-1">{k.note}</div>}
          </div>
        ))}
      </div>

      {/* 6 Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-[#E2E8F0] rounded-[12px] p-6">
          <h2 className="text-sm font-semibold text-[#0F172A] mb-4">1. Évolution du chiffre d’affaires encaissé (FCFA)</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={timeSeriesData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748B' }} />
                <YAxis tick={{ fontSize: 11, fill: '#64748B' }} tickFormatter={(v) => `${Math.round(v / 1000)}k`} />
                <Tooltip formatter={(val) => formatFcfa(Number(val ?? 0))} />
                <Area type="monotone" dataKey="revenue" name="CA encaissé" stroke="#1D4ED8" fill="#1D4ED8" fillOpacity={0.12} strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white border border-[#E2E8F0] rounded-[12px] p-6">
          <h2 className="text-sm font-semibold text-[#0F172A] mb-4">2. Évolution du volume de commandes</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={timeSeriesData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748B' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} />
                <Tooltip />
                <Bar dataKey="orders" name="Commandes" fill="#0F172A" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white border border-[#E2E8F0] rounded-[12px] p-6">
          <h2 className="text-sm font-semibold text-[#0F172A] mb-4">3. Répartition des commandes par statut</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={statusData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={85} label>
                  {statusData.map((_, i) => (
                    <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white border border-[#E2E8F0] rounded-[12px] p-6">
          <h2 className="text-sm font-semibold text-[#0F172A] mb-4">4. Produits les plus vendus (FCFA)</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={topProducts} layout="vertical" margin={{ left: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis type="number" tick={{ fontSize: 11, fill: '#64748B' }} tickFormatter={(v) => `${Math.round(v / 1000)}k`} />
                <YAxis type="category" dataKey="name" width={135} tick={{ fontSize: 11, fill: '#475569' }} />
                <Tooltip formatter={(val) => formatFcfa(Number(val ?? 0))} />
                <Bar dataKey="revenue" name="Ventes" fill="#1D4ED8" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white border border-[#E2E8F0] rounded-[12px] p-6">
          <h2 className="text-sm font-semibold text-[#0F172A] mb-4">5. Catégories les plus performantes (FCFA)</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={topCategories}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748B' }} />
                <YAxis tick={{ fontSize: 11, fill: '#64748B' }} tickFormatter={(v) => `${Math.round(v / 1000)}k`} />
                <Tooltip formatter={(val) => formatFcfa(Number(val ?? 0))} />
                <Bar dataKey="revenue" name="Ventes" fill="#15803D" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white border border-[#E2E8F0] rounded-[12px] p-6">
          <h2 className="text-sm font-semibold text-[#0F172A] mb-4">6. Évolution des nouveaux clients</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={customerSeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748B' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} />
                <Tooltip />
                <Line type="monotone" dataKey="clients" name="Clients cumulés" stroke="#0F172A" strokeWidth={2} dot={{ r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Actionable operational panels */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-[#E2E8F0] rounded-[12px] p-6 space-y-4">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#E2E8F0]">
            <h2 className="text-sm font-semibold text-[#0F172A]">
              Commandes à confirmer ({pendingOrdersList.length})
            </h2>
            <button
              type="button"
              onClick={() => navigate({ page: 'superadmin', section: 'orders' })}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#1D4ED8] hover:underline cursor-pointer whitespace-nowrap"
            >
              Voir tout
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          {pendingOrdersList.length === 0 ? (
            <p className="text-xs text-[#64748B]">Aucune commande en attente de confirmation.</p>
          ) : (
            <div className="divide-y divide-[#F1F5F9]">
              {pendingOrdersList.map((o) => (
                <button
                  key={o.id}
                  type="button"
                  onClick={() => navigate({ page: 'superadmin', section: 'orders' })}
                  className="w-full py-2.5 flex items-center justify-between gap-3 text-left hover:bg-[#F8FAFC] px-2 -mx-2 rounded-lg cursor-pointer"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-mono-num font-semibold text-[#0F172A]">
                      {o.orderNumber}
                    </div>
                    <div className="text-xs text-[#64748B] truncate">
                      {o.customerName} · {o.commune} · {formatShortDate(o.createdAt)}
                    </div>
                  </div>
                  <span className="text-xs font-mono-num font-semibold text-[#0F172A] shrink-0">
                    {formatFcfa(o.totalFcfa)}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white border border-[#E2E8F0] rounded-[12px] p-6 space-y-4">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#E2E8F0]">
            <h2 className="text-sm font-semibold text-[#0F172A]">
              Alertes stock bas / ruptures ({lowStockList.length})
            </h2>
            <button
              type="button"
              onClick={() => navigate({ page: 'superadmin', section: 'products' })}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#1D4ED8] hover:underline cursor-pointer whitespace-nowrap"
            >
              Gérer les stocks
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          {lowStockList.length === 0 ? (
            <p className="text-xs text-[#64748B]">Tous les produits disposent d’un stock suffisant.</p>
          ) : (
            <div className="divide-y divide-[#F1F5F9]">
              {lowStockList.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => navigate({ page: 'superadmin', section: 'operations' })}
                  className="w-full py-2.5 flex items-center justify-between gap-3 text-left hover:bg-[#F8FAFC] px-2 -mx-2 rounded-lg cursor-pointer"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-medium text-[#0F172A] truncate">{p.name}</div>
                    <div className="text-[11px] font-mono-num text-[#64748B]">
                      SKU {p.sku} · Seuil {p.lowStockThreshold}
                    </div>
                  </div>
                  <span
                    className={`text-xs font-mono-num font-semibold shrink-0 ${
                      p.stockQuantity <= 0 ? 'text-[#B91C1C]' : 'text-[#B45309]'
                    }`}
                  >
                    {p.stockQuantity <= 0 ? 'Rupture' : `${p.stockQuantity} restant(s)`}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
