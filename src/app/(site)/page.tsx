import { Container } from "@/components/ui/Container";
import { copy } from "@/lib/copy";

// Temporary placeholder until the home page is built (build-plan 1.12).
export default function Home() {
  return (
    <Container className="py-20">
      <h1 className="m-0 font-title text-logo text-accent">{copy.placeholder.title}</h1>
      <p>{copy.placeholder.body}</p>
    </Container>
  );
}
