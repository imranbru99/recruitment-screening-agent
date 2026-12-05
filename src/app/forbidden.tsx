import { StatusScreen } from "@/components/status-screen";

export default function Forbidden() {
  return (
    <StatusScreen
      code="403"
      title="You do not have access to that."
      body="Your role can use the parts of the desk granted in the database. Ask an admin if this action belongs in your work."
    />
  );
}
