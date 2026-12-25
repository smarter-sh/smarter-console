/**
 * The Details tab of a Database. Its owner's has the login and the backup as well (OwnedDatabaseDetail), which the
 * backend gives nobody else.
 */
import { DetailField, DetailOverview, DetailSection, gettext, ResourceMetadataSection } from "@smarter/common";
import type { ReactNode } from "react";

import type { Database, StoredDataViewProps } from "../lib/Types";
import { BackupSection } from "./BackupSection";
import { DatabaseToolbar } from "./DatabaseToolbar";
import { LoginSection } from "./LoginSection";
import { StatusBadge } from "./StatusBadge";
import { StoredDataSections } from "./StoredDataSections";

export function DatabaseDetail({
  sessionContext,
  object,
  onRequery,
  filtering,
  children,
}: StoredDataViewProps<Database> & { children?: ReactNode }) {
  return (
    <>
      <DetailOverview description={object.description}>
        <StatusBadge stored={object} />
        <DatabaseToolbar sessionContext={sessionContext} object={object} onRequery={onRequery} />
      </DetailOverview>
      <StoredDataSections stored={object} />
      <DetailSection title={gettext("Your app's connection")} icon="data">
        <DetailField
          label={gettext("SqlConnection")}
          value={object.connectionName}
          type="code"
          help={gettext("The app's SqlPlugins name it to read and change the data.")}
        />
      </DetailSection>
      {children}
      <ResourceMetadataSection resource={object} filtering={filtering} />
    </>
  );
}

export function OwnedDatabaseDetail(props: StoredDataViewProps<Database>) {
  const { sessionContext, object } = props;
  return (
    <DatabaseDetail {...props}>
      {object.status === "ready" && (
        <>
          <LoginSection sessionContext={sessionContext} database={object} />
          <BackupSection sessionContext={sessionContext} database={object} />
        </>
      )}
    </DatabaseDetail>
  );
}
