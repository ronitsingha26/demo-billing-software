'use client';
import { useEffect, useRef, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useDataStore } from '@/stores/dataStore';
import { format } from 'date-fns';
import { Printer, ArrowLeft, X, Building2, MapPin, Phone, Mail, Hash } from 'lucide-react';
import { useReactToPrint } from 'react-to-print';

interface InvoiceDetail {
  id: string; invoice_number: string; status: string;
  created_at: string; notes?: string;
  subtotal: number; tax_total: number; discount: number; grand_total: number;
  customer?: { name: string; phone?: string; address?: string; gst_number?: string };
  customer_name?: string;
  creator: { name: string };
  items: { id: string; qty: number; unit_price: number; tax_pct: number; total_price: number; product: { name: string; sku?: string } }[];
  shop: { name: string; gst_number?: string; address?: string; phone?: string; email: string };
}

export default function InvoiceDetailPage() {
  const { id } = useParams() as { id: string };
  const router = useRouter();
  const [invoice, setInvoice] = useState<InvoiceDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [cancelling, setCancelling] = useState(false);
  const printRef = useRef<HTMLDivElement>(null);

  const { invoices: storeInvoices, products, customers } = useDataStore();

  useEffect(() => {
    setLoading(true);
    setTimeout(() => {
      const inv = storeInvoices.find(i => i.id === id);
      if (!inv) {
        setInvoice(null);
        setLoading(false);
        return;
      }
      
      const customer = customers.find(c => c.id === inv.customer_id) || undefined;
      
      const enrichedItems = inv.items.map((item, index) => {
        const product = products.find(p => p.id === item.product_id) || { name: 'Unknown Product', sku: '' };
        return {
          id: `item-${index}`,
          qty: item.qty,
          unit_price: item.unit_price,
          tax_pct: item.tax_pct,
          total_price: item.qty * item.unit_price * (1 + item.tax_pct / 100),
          product: { name: product.name, sku: product.sku }
        };
      });

      const detail: InvoiceDetail = {
        id: inv.id,
        invoice_number: inv.invoice_number,
        status: 'PAID',
        created_at: inv.created_at,
        notes: 'Thank you for your business!',
        subtotal: inv.subtotal,
        tax_total: inv.tax,
        discount: inv.discount,
        grand_total: inv.grand_total,
        customer,
        customer_name: inv.customer_name,
        creator: { name: 'Demo User' },
        items: enrichedItems,
        shop: { name: 'Demo Shop', email: 'demo@shop.com', phone: '123-456-7890' }
      };
      
      setInvoice(detail);
      setLoading(false);
    }, 300);
  }, [id, storeInvoices, products, customers]);

  const handlePrint = useReactToPrint({ contentRef: printRef, documentTitle: invoice?.invoice_number });

  const handleCancel = async () => {
    if (!confirm('Cancel this invoice? Stock will be restored.')) return;
    setCancelling(true);
    setTimeout(() => {
      setInvoice((prev) => prev ? { ...prev, status: 'CANCELLED' } : prev);
      setCancelling(false);
    }, 400);
  };

  const fmt = (n: number) => `₹${Number(n).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="w-8 h-8 border-2 border-t-blue-600 border-r-blue-600 border-b-transparent border-l-transparent rounded-full animate-spin" />
    </div>
  );
  if (!invoice) return <div className="text-center text-muted-foreground py-20">Invoice not found</div>;

  const statusConfig: Record<string, { bg: string; text: string; dot: string; label: string }> = {
    PAID:      { bg: 'bg-emerald-50',  text: 'text-emerald-700', dot: 'bg-emerald-500', label: 'PAID' },
    DRAFT:     { bg: 'bg-blue-50',     text: 'text-blue-700',    dot: 'bg-blue-500',    label: 'DRAFT' },
    CANCELLED: { bg: 'bg-red-50',      text: 'text-red-700',     dot: 'bg-red-500',     label: 'CANCELLED' },
  };
  const sc = statusConfig[invoice.status] ?? { bg: 'bg-gray-50', text: 'text-gray-700', dot: 'bg-gray-400', label: invoice.status };

  return (
    <div className="max-w-4xl mx-auto space-y-5 animate-fade-in">

      {/* ── Action Bar ───────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <button onClick={() => router.back()} className="btn-ghost py-2 px-3 flex items-center gap-1.5 text-sm">
          <ArrowLeft className="w-4 h-4" /> Back to Invoices
        </button>
        <div className="flex gap-2">
          {invoice.status !== 'CANCELLED' && (
            <button onClick={handleCancel} disabled={cancelling}
              className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-semibold bg-red-50 text-red-600 hover:bg-red-100 border border-red-200 transition-colors disabled:opacity-50">
              <X className="w-4 h-4" /> {cancelling ? 'Cancelling…' : 'Cancel Invoice'}
            </button>
          )}
          <button onClick={handlePrint}
            className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-semibold bg-blue-600 text-white hover:bg-blue-700 transition-colors shadow-sm">
            <Printer className="w-4 h-4" /> Print / Save PDF
          </button>
        </div>
      </div>

      {/* ── Printable Invoice ─────────────────────────────────────── */}
      <div className="pb-10">
        <div
          ref={printRef}
          className="bg-white text-gray-900 max-w-[210mm] mx-auto shadow-xl print:shadow-none"
          style={{ fontFamily: "'DM Sans', 'Helvetica Neue', sans-serif" }}
        >

          {/* === TOP BAND === */}
          <div
            className="relative overflow-hidden"
            style={{
              background: 'linear-gradient(135deg, #1e3a5f 0%, #1d4ed8 60%, #2563eb 100%)',
              printColorAdjust: 'exact',
              WebkitPrintColorAdjust: 'exact',
            }}
          >
            {/* Subtle geometric watermark */}
            <div className="absolute inset-0 opacity-10 pointer-events-none select-none" style={{ printColorAdjust: 'exact', WebkitPrintColorAdjust: 'exact' }}>
              <svg width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
                <defs>
                  <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
                    <path d="M 40 0 L 0 0 0 40" fill="none" stroke="white" strokeWidth="0.8"/>
                  </pattern>
                </defs>
                <rect width="100%" height="100%" fill="url(#grid)" />
              </svg>
            </div>

            <div className="relative px-8 py-7 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              {/* Shop identity */}
              <div>
                <div className="text-white/60 text-[10px] uppercase tracking-[0.2em] font-semibold mb-1">Issued by</div>
                <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight leading-tight mb-1">
                  {invoice.shop.name}
                </h1>
                {invoice.shop.gst_number && (
                  <div className="flex items-center gap-1.5 text-white/70 text-xs font-mono mt-1">
                    <Hash className="w-3 h-3" /> GST: {invoice.shop.gst_number}
                  </div>
                )}
              </div>

              {/* Invoice badge */}
              <div className="sm:text-right">
                <div className="text-white/40 text-[10px] uppercase tracking-[0.25em] font-bold mb-1">Tax Invoice</div>
                <div className="text-white font-black text-2xl sm:text-3xl font-mono tracking-tight">
                  {invoice.invoice_number}
                </div>
                <div className="text-white/70 text-xs mt-1.5">
                  {format(new Date(invoice.created_at), 'dd MMMM yyyy')}
                </div>
              </div>
            </div>

            {/* Status strip */}
            <div
              className="px-8 py-2 flex items-center justify-between"
              style={{ background: 'rgba(0,0,0,0.18)', printColorAdjust: 'exact', WebkitPrintColorAdjust: 'exact' }}
            >
              <div className="flex items-center gap-2">
                <span className={`inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full text-[10px] font-bold tracking-widest uppercase ${sc.bg} ${sc.text}`}
                  style={{ printColorAdjust: 'exact', WebkitPrintColorAdjust: 'exact' }}>
                  <span className={`w-1.5 h-1.5 rounded-full ${sc.dot}`} style={{ printColorAdjust: 'exact', WebkitPrintColorAdjust: 'exact' }} />
                  {sc.label}
                </span>
              </div>
              <div className="text-white/50 text-[10px] uppercase tracking-widest">
                Prepared by {invoice.creator.name}
              </div>
            </div>
          </div>

          {/* === BODY === */}
          <div className="px-8 py-8">

            {/* Shop contact + Customer info in two-column card */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-8">

              {/* From */}
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-5"
                style={{ printColorAdjust: 'exact', WebkitPrintColorAdjust: 'exact' }}>
                <div className="flex items-center gap-2 mb-3">
                  <Building2 className="w-3.5 h-3.5 text-blue-600" />
                  <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-blue-600">From</span>
                </div>
                <p className="font-bold text-gray-800 text-sm mb-2">{invoice.shop.name}</p>
                {invoice.shop.address && (
                  <div className="flex gap-1.5 text-xs text-gray-500 mb-1">
                    <MapPin className="w-3 h-3 mt-0.5 shrink-0 text-slate-400" />
                    <span>{invoice.shop.address}</span>
                  </div>
                )}
                {invoice.shop.phone && (
                  <div className="flex gap-1.5 text-xs text-gray-500 mb-1">
                    <Phone className="w-3 h-3 mt-0.5 shrink-0 text-slate-400" />
                    <span>{invoice.shop.phone}</span>
                  </div>
                )}
                {invoice.shop.email && (
                  <div className="flex gap-1.5 text-xs text-gray-500">
                    <Mail className="w-3 h-3 mt-0.5 shrink-0 text-slate-400" />
                    <span>{invoice.shop.email}</span>
                  </div>
                )}
              </div>

              {/* To */}
              {(invoice.customer || invoice.customer_name) && (
                <div className="rounded-xl border border-blue-100 bg-blue-50/60 p-5"
                  style={{ printColorAdjust: 'exact', WebkitPrintColorAdjust: 'exact' }}>
                  <div className="flex items-center gap-2 mb-3">
                    <Building2 className="w-3.5 h-3.5 text-blue-600" />
                    <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-blue-600">Bill To</span>
                  </div>
                  <p className="font-bold text-gray-800 text-sm mb-2">
                    {invoice.customer_name || invoice.customer?.name}
                  </p>
                  {invoice.customer?.phone && (
                    <div className="flex gap-1.5 text-xs text-gray-500 mb-1">
                      <Phone className="w-3 h-3 mt-0.5 shrink-0 text-slate-400" />
                      <span>{invoice.customer.phone}</span>
                    </div>
                  )}
                  {invoice.customer?.address && (
                    <div className="flex gap-1.5 text-xs text-gray-500 mb-1">
                      <MapPin className="w-3 h-3 mt-0.5 shrink-0 text-slate-400" />
                      <span>{invoice.customer.address}</span>
                    </div>
                  )}
                  {invoice.customer?.gst_number && (
                    <div className="flex gap-1.5 text-xs text-gray-500 font-mono">
                      <Hash className="w-3 h-3 mt-0.5 shrink-0 text-slate-400" />
                      <span>GST: {invoice.customer.gst_number}</span>
                    </div>
                  )}
                  {!invoice.customer && invoice.customer_name && (
                    <p className="text-[10px] text-blue-400 italic mt-2">Walk-in Customer</p>
                  )}
                </div>
              )}
            </div>

            {/* ── Line Items Table ─────────────────────────────────── */}
            <div className="mb-8 overflow-x-auto -mx-1">
              <table className="w-full text-left border-collapse min-w-[520px]">
                <thead>
                  <tr style={{ background: '#1e3a5f', printColorAdjust: 'exact', WebkitPrintColorAdjust: 'exact' }}>
                    <th className="py-3 px-4 text-[10px] font-bold uppercase tracking-widest text-white/70 w-10">#</th>
                    <th className="py-3 px-4 text-[10px] font-bold uppercase tracking-widest text-white">Item Description</th>
                    <th className="py-3 px-4 text-[10px] font-bold uppercase tracking-widest text-white/70 text-center">Qty</th>
                    <th className="py-3 px-4 text-[10px] font-bold uppercase tracking-widest text-white/70 text-right">Unit Price</th>
                    <th className="py-3 px-4 text-[10px] font-bold uppercase tracking-widest text-white/70 text-right">Tax</th>
                    <th className="py-3 px-4 text-[10px] font-bold uppercase tracking-widest text-white text-right">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {invoice.items.map((item, i) => (
                    <tr
                      key={item.id}
                      className="border-b border-slate-100"
                      style={{
                        background: i % 2 === 0 ? '#ffffff' : '#f8fafc',
                        printColorAdjust: 'exact',
                        WebkitPrintColorAdjust: 'exact',
                      }}
                    >
                      <td className="py-4 px-4 text-xs text-slate-400 font-mono font-medium">
                        {String(i + 1).padStart(2, '0')}
                      </td>
                      <td className="py-4 px-4">
                        <div className="font-semibold text-sm text-gray-900">{item.product.name}</div>
                        {item.product.sku && (
                          <div className="text-[10px] font-mono text-slate-400 mt-0.5 uppercase tracking-wider">
                            SKU: {item.product.sku}
                          </div>
                        )}
                      </td>
                      <td className="py-4 px-4 text-center text-sm font-bold text-slate-700">{item.qty}</td>
                      <td className="py-4 px-4 text-right font-mono text-sm text-slate-600">{fmt(item.unit_price)}</td>
                      <td className="py-4 px-4 text-right font-mono text-sm text-slate-500">{item.tax_pct}%</td>
                      <td className="py-4 px-4 text-right font-mono text-sm font-bold text-gray-900">{fmt(item.total_price)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* ── Totals + Notes Row ───────────────────────────────── */}
            <div className="flex flex-col sm:flex-row gap-6 sm:justify-between sm:items-start mb-8">

              {/* Notes */}
              <div className="flex-1">
                {invoice.notes && (
                  <div className="rounded-xl border border-blue-100 bg-blue-50/40 p-5 max-w-sm"
                    style={{ printColorAdjust: 'exact', WebkitPrintColorAdjust: 'exact' }}>
                    <p className="text-[10px] uppercase tracking-widest font-bold text-blue-600 mb-2">Notes & Terms</p>
                    <p className="text-sm text-gray-600 leading-relaxed">{invoice.notes}</p>
                  </div>
                )}
              </div>

              {/* Totals box */}
              <div className="w-full sm:w-72 shrink-0">
                <div className="rounded-xl border border-slate-200 overflow-hidden"
                  style={{ printColorAdjust: 'exact', WebkitPrintColorAdjust: 'exact' }}>
                  <div className="px-5 py-3 bg-slate-50 border-b border-slate-200"
                    style={{ printColorAdjust: 'exact', WebkitPrintColorAdjust: 'exact' }}>
                    <span className="text-[10px] uppercase tracking-widest font-bold text-slate-500">Summary</span>
                  </div>
                  <div className="px-5 py-4 space-y-2.5 bg-white">
                    <div className="flex justify-between text-sm text-slate-600">
                      <span>Subtotal</span>
                      <span className="font-mono">{fmt(invoice.subtotal)}</span>
                    </div>
                    <div className="flex justify-between text-sm text-slate-600">
                      <span>GST / Tax</span>
                      <span className="font-mono">{fmt(invoice.tax_total)}</span>
                    </div>
                    {Number(invoice.discount) > 0 && (
                      <div className="flex justify-between text-sm text-emerald-600 font-medium">
                        <span>Discount</span>
                        <span className="font-mono">− {fmt(invoice.discount)}</span>
                      </div>
                    )}
                  </div>
                  <div
                    className="px-5 py-4 flex justify-between items-center"
                    style={{ background: '#1e3a5f', printColorAdjust: 'exact', WebkitPrintColorAdjust: 'exact' }}
                  >
                    <span className="text-white font-bold text-sm uppercase tracking-wider">Grand Total</span>
                    <span className="text-white font-black text-xl font-mono tracking-tight">{fmt(invoice.grand_total)}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* ── Footer ───────────────────────────────────────────── */}
            <div
              className="rounded-xl px-6 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mt-4"
              style={{ background: '#f1f5f9', printColorAdjust: 'exact', WebkitPrintColorAdjust: 'exact' }}
            >
              <div>
                <p className="text-xs font-semibold text-slate-700">Thank you for your business.</p>
                <p className="text-[10px] text-slate-400 mt-0.5 font-mono">
                  Invoice Date: {format(new Date(invoice.created_at), 'MM/dd/yyyy')} · Ref: {invoice.invoice_number}
                </p>
              </div>
              <div className="sm:text-right">
                <div className="border-t border-slate-300 w-36 sm:ml-auto mb-1 mt-6 sm:mt-0" />
                <p className="text-[10px] text-slate-500 uppercase tracking-widest">Authorized Signatory</p>
                <p className="text-xs font-semibold text-slate-700 mt-0.5">{invoice.creator.name}</p>
              </div>
            </div>

          </div>

          {/* === BOTTOM ACCENT BAR === */}
          <div
            style={{
              height: '6px',
              background: 'linear-gradient(90deg, #1e3a5f 0%, #2563eb 50%, #60a5fa 100%)',
              printColorAdjust: 'exact',
              WebkitPrintColorAdjust: 'exact',
            }}
          />
        </div>
      </div>
    </div>
  );
}