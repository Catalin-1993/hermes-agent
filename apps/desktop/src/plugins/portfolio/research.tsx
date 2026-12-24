/**
 * Research: pick a coin or stock, read its sheet, ask the investment team for an analysis, and read
 * the reports the team saves. The sheet and the reports come from the backend; the analysis itself is
 * the agents' work in an ordinary chat, which the owner starts.
 */

import { useQuery } from '@hermes/plugin-sdk'
import { type ReactNode, useState } from 'react'

import { fetchResearchReports, fetchResearchSheet } from './api'
import { COPY } from './copy'
import { MarketDataCard } from './market-data-card'
import { AskTeamCard } from './research-ask'
import { ReportReader, ReportsCard } from './research-reports'
import { SafetyCard } from './research-safety'
import { SheetCard } from './research-sheet'
import { type Pick, PickFirst, SymbolPicker, useWatchedSymbols } from './symbol-picker'
import { Columns } from './ui'
import { serviceReady } from './use-stock-feed'

function SheetArea({ dir, pick, picker, side }: { dir: string; pick: Pick; picker: ReactNode; side: ReactNode }) {
  const copy = COPY.research

  const { data, error, isLoading } = useQuery({
    queryFn: () => fetchResearchSheet(pick.symbol, pick.kind),
    queryKey: ['portfolio', 'research', 'sheet', pick.kind, pick.symbol],
    refetchInterval: query => (serviceReady(query.state.data?.status) ? 300_000 : 3_000),
    staleTime: 60_000
  })

  if (isLoading || error || !data) {
    const message = error instanceof Error ? error.message : undefined

    return (
      <Columns
        main={
          <PickFirst
            description={isLoading ? undefined : message}
            picker={picker}
            title={isLoading ? copy.loadingSheet : copy.sheetFailed}
          />
        }
        side={side}
      />
    )
  }

  return (
    <Columns
      main={
        <>
          {serviceReady(data.status) ? (
            <SheetCard picker={picker} sheet={data} />
          ) : (
            <>
              <MarketDataCard status={data.status} where="research" />
              <PickFirst picker={picker} title={data.symbol} />
            </>
          )}
          <AskTeamCard dir={dir} sheet={data} />
        </>
      }
      side={side}
    />
  )
}

export function ResearchSection() {
  const { data: listed } = useQuery({
    queryFn: fetchResearchReports,
    queryKey: ['portfolio', 'research', 'reports'],
    refetchInterval: 20_000
  })

  const [picked, setPicked] = useState<null | Pick>(null)
  const [openReport, setOpenReport] = useState<null | string>(null)
  const [onlySymbol, setOnlySymbol] = useState(false)

  const unique = useWatchedSymbols()
  const pick = picked ?? unique[0] ?? null
  const dir = listed?.dir ?? ''

  const picker = (
    <SymbolPicker
      current={pick}
      onPick={next => {
        setPicked(next)
        setOpenReport(null)
      }}
      suggestions={unique.slice(0, 24)}
    />
  )

  const side = (
    <>
      <ReportsCard
        dir={dir}
        onlySymbol={onlySymbol}
        onOpen={setOpenReport}
        onToggleOnly={() => setOnlySymbol(!onlySymbol)}
        open={openReport}
        reports={listed?.reports ?? []}
        symbol={pick?.symbol ?? ''}
      />
      <SafetyCard dir={dir} onOpen={setOpenReport} reports={listed?.reports ?? []} />
    </>
  )

  return (
    <div className="contents" data-portfolio-research="">
      {openReport ? (
        <Columns main={<ReportReader name={openReport} onClose={() => setOpenReport(null)} />} side={side} />
      ) : pick ? (
        <SheetArea dir={dir} key={`${pick.kind}:${pick.symbol}`} pick={pick} picker={picker} side={side} />
      ) : (
        <Columns main={<PickFirst picker={picker} />} side={side} />
      )}
    </div>
  )
}
