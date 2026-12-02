import Link from "next/link";

export default function NotFound() {
  return (
    <div className="page max-w-lg py-24 text-center">
      <p className="eyebrow">Not found</p>
      <h1 className="mt-2 text-4xl">This page isn&rsquo;t in the portfolio.</h1>
      <Link href="/" className="btn btn-outline mt-6">
        Back to the front page
      </Link>
    </div>
  );
}
