import AuthForm from "../ui/auth-form";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const params = await searchParams;
  const requested = params.next ?? "";
  const destination = requested.startsWith("/") && !requested.startsWith("//") ? requested : undefined;
  return <AuthForm mode="login" destination={destination}/>;
}
