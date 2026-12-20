import { Download, Receipt, Users } from 'lucide-react';
import { PageHeader } from '@/components/ui';

const exports = [
  { href: '/api/admin/export/investors', title: 'Investors', text: 'Name, contact details, status, number of investments, total invested and join date.', Icon: Users },
  { href: '/api/admin/export/transactions', title: 'Transactions', text: 'Reference, investor, amount, currency, status, payment method and timestamps.', Icon: Receipt },
];

export default function ExportData() {
  return (
    <>
      <PageHeader title="Export Data" subtitle="Download CSV files that open in Excel or Google Sheets. Every export is recorded in the security log." />
      <div className="grid max-w-4xl gap-6 md:grid-cols-2">
        {exports.map(({ href, title, text, Icon }) => (
          <div key={href} className="card">
            <span className="grid h-12 w-12 place-items-center rounded-xl bg-navy-800 text-gold-400"><Icon size={22} /></span>
            <h2 className="mt-5 font-serif text-3xl text-navy-900">{title}</h2>
            <p className="mt-2 text-sm text-navy-600">{text}</p>
            <a href={href} className="btn btn-gold mt-6"><Download size={16} /> Download CSV</a>
          </div>
        ))}
      </div>
    </>
  );
}
