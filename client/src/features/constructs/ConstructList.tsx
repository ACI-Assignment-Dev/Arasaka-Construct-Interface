import type { Construct } from "@aci/shared";
import { Link } from "react-router";
import styles from "../../styles/ConstructArchive.module.css";


type ConstructListProps = {
    constructs: Construct[]
    selectedId?: string
}

export function ConstructList({ constructs, selectedId }: ConstructListProps) {
    // const sortedConstructs = [...constructs].sort((a, b) => a.name.localeCompare(b.name))

    return (
        <aside className={styles.listPanel} aria-labelledby="list-heading">
            <div className={styles.panelHeading}>
                <span className={styles.eyebrow}>ARCHIVE INDEX</span>
                <div className={styles.headingRow}>
                    <h2 id="list-heading">Constructs</h2>
                    <span className={styles.count}>{constructs.length.toString().padStart(2, '0')}</span>
                </div>
            </div>
            <nav className={styles.recordList} aria-label="Construct records">
                {constructs.length === 0 && <p className={styles.emptyList}>No constructs in the archive yet.</p>}
                {constructs.map((construct) => {
                    const selected = construct._id === selectedId
                    const meta = [construct.alias && `"${construct.alias}"`, construct.affiliation].filter(Boolean).join(' · ')
                    return (
                        <Link
                            key={construct._id}
                            to={`/constructs/${construct._id}`}
                            className={`${styles.record} ${selected ? styles.selected : ''}`}
                            aria-current={selected ? 'page' : undefined}
                        >
              <span className={styles.recordTitle}>
                <span className={styles.recordName}>{construct.name}</span>
                <span className={styles.recordStatus}>{construct.status}</span>
              </span>
                            {meta && <span className={styles.recordMeta}>{meta}</span>}
                            <span className={styles.recordStats}>
                <span>Integrity {construct.integrity === undefined ? 'unknown' : `${construct.integrity}%`}</span>
                <span>Clearance {construct.clearanceLevel}</span>
              </span>
                        </Link>
                    )
                })}
            </nav>
        </aside>
    )
}
