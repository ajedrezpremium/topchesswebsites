import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto max-w-2xl px-4 py-16 text-center"><h1 className="font-serif text-3xl">No encontrado</h1><p className="mt-3">Esta ficha o página no existe o no es pública.</p><Link className="mt-5 inline-block underline" href="/es">Volver al ranking</Link></main>
  );
}
