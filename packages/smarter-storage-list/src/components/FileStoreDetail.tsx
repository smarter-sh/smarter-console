/** The Details tab of a FileStore. */
import { DetailOverview, ResourceMetadataSection } from "@smarter/common";

import type { FileStore, StoredDataViewProps } from "../lib/Types";
import { FileStoreToolbar } from "./FileStoreToolbar";
import { StatusBadge } from "./StatusBadge";
import { StoredDataSections } from "./StoredDataSections";

export function FileStoreDetail({ sessionContext, object, onRequery, filtering }: StoredDataViewProps<FileStore>) {
  return (
    <>
      <DetailOverview description={object.description}>
        <StatusBadge stored={object} />
        <FileStoreToolbar sessionContext={sessionContext} object={object} onRequery={onRequery} />
      </DetailOverview>
      <StoredDataSections stored={object} />
      <ResourceMetadataSection resource={object} filtering={filtering} />
    </>
  );
}
