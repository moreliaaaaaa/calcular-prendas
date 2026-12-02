import { GarmentsView } from "@/features";

export function WorkspaceContent({ active, actions, user }) {
  return (
    <div className="content-scroll">
      <GarmentsView active={active} actions={actions} user={user} />
    </div>
  );
}
