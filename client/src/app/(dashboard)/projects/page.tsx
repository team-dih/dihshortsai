import Link from "next/link";

import { PageHeading } from "@/components/dashboard/page-heading";
import { ProjectList } from "@/components/dashboard/project-list";
import { Button } from "@/components/ui/button";

export default function ProjectsPage() {
  return (
    <>
      <PageHeading
        title="My Projects"
        description="Every project saved in this browser. Open one to keep editing."
        actions={<Button render={<Link href="/templates" />}>New project</Button>}
      />
      <ProjectList />
    </>
  );
}
