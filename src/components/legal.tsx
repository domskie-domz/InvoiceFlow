import Link from "next/link"; import { Logo, Notice } from "./ui";
export default function Legal({ title, sections }: { title: string; sections: [string, string][] }) {
  return <main className="mx-auto max-w-3xl px-4 py-10 space-y-5"><Logo /><h1 className="text-3xl font-bold">{title}</h1>
    <Notice>Editable template — <strong>requires legal review before launch.</strong> No regulatory certification or legal compliance is claimed.</Notice>
    {sections.map(([h, b]) => <section key={h}><h2 className="font-semibold text-lg">{h}</h2><p className="text-slate-600 mt-1 whitespace-pre-line">{b}</p></section>)}
    <p className="text-sm"><Link href="/" className="text-brand font-medium">← Home</Link></p></main>;
}
