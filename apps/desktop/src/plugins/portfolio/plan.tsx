/**
 * Plan: the investment plan of one portfolio variant held against the portfolio as it stands — target
 * allocation and what would restore it, where the next contribution goes and where it could lead, the rules and whether they hold, the goals and how far each
 * is, and the strategy in words. The owner edits it here; the team can propose or review it through
 * a chat. The plan itself lives in the backend's plan file, beside the journal.
 */

import { Button, cn, Codicon, EmptyState, host, useMutation, useQuery, useQueryClient } from '@hermes/plugin-sdk'
import { type ReactNode, useState } from 'react'

import {
  fetchDashboard,
  fetchPlan,
  fetchResearchReports,
  type InvestmentPlan,
  planKey,
  type PortfolioDashboard,
  portfolioKey,
  type PortfolioPlan,
  savePlan
} from './api'
import { COPY } from './copy'
import { dateLabel, euro, percent } from './format'
import { AllocationCard, GoalsCard, RulesCard, ThesisCard } from './plan-cards'
import type { Editing } from './plan-fields'
import {
  CASH_CLASS,
  type ClassRow,
  classRows,
  type GoalProgress,
  goalProgress,
  type RuleCheck,
  ruleChecks,
  targetSum
} from './plan-math'
import { ContributionCard, ProfileCard, ProjectionCard } from './plan-outlook'
import { type PlanAsk, planPrompt } from './plan-prompt'
import { Segmented } from './segmented'
import { AgentSelect, handToAgent, useTeamAgent } from './team-chat'
import { BTN, BTN_PRIMARY, CARD, CARD_PAD, CardHead, COLUMNS, FIELD, FIGURE, LABEL, MUTED, STACK } from './ui'

function PlanAskCard({ data, plan, rows }: { data: PortfolioDashboard; plan: PortfolioPlan; rows: ClassRow[] }) {
  const copy = COPY.plan.ask
  const { agent, agents, choose } = useTeamAgent()
  const { data: research } = useQuery({ queryFn: fetchResearchReports, queryKey: ['portfolio', 'research', 'reports'] })
  const [ask, setAsk] = useState<PlanAsk>(plan.saved ? 'review' : 'propose')
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)

  const prepare = async () => {
    setBusy(true)
    await handToAgent(
      agent,
      planPrompt({
        ask,
        classes: plan.classes,
        data,
        file: plan.file,
        note,
        plan: plan.plan,
        researchDir: research?.dir ?? '',
        rows,
        today: new Date().toISOString().slice(0, 10)
      })
    )
    setBusy(false)
  }

  return (
    <section className={cn(CARD, CARD_PAD, 'gap-3.5')} data-portfolio-plan-ask="" id="cere-echipei">
      <CardHead subtitle={copy.subtitle} title={copy.title} />
      <AgentSelect agent={agent} agents={agents} onChoose={choose} />
      <Segmented
        fill
        label={copy.kind}
        onSelect={setAsk}
        options={[
          { id: 'propose', text: copy.kinds.propose },
          { id: 'review', text: copy.kinds.review }
        ]}
        value={ask}
      />
      <p className={cn('m-0 text-[0.75rem] leading-relaxed', MUTED)}>{copy.hints[ask]}</p>
      <textarea
        aria-label={copy.noteLabel}
        className={cn(FIELD, 'h-auto min-h-16 resize-y py-3')}
        maxLength={600}
        onChange={event => setNote(event.target.value)}
        placeholder={copy.notePlaceholder}
        value={note}
      />
      <button className={BTN_PRIMARY} disabled={busy || !agent} onClick={() => void prepare()} type="button">
        <Codicon name="comment" size="1rem" />
        {COPY.research.ask.prepare}
      </button>
    </section>
  )
}

function VariantSwitch({
  onSelect,
  value,
  variants
}: {
  onSelect: (name: string) => void
  value: string
  variants: string[]
}) {
  return variants.length > 1 ? (
    <Segmented
      label={COPY.dashboard.variant}
      large
      onSelect={onSelect}
      options={variants.map(name => ({ id: name, text: COPY.dashboard.variantName(name) }))}
      value={value}
    />
  ) : null
}

function useSavePlan(variant: string, onSaved: () => void) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (next: InvestmentPlan) => savePlan(variant, next),
    onError: error =>
      host.notify({ kind: 'error', message: `${COPY.plan.saveFailed} ${error instanceof Error ? error.message : ''}` }),
    onSuccess: saved => {
      queryClient.setQueryData(planKey(variant), saved)
      onSaved()
    }
  })
}

/** The plan against the portfolio in four figures: the rules, the widest drift, what to move, the next goal. */
function PlanSummary({
  checks,
  data,
  goals,
  rows
}: {
  checks: RuleCheck[]
  data: PortfolioDashboard
  goals: GoalProgress[]
  rows: ClassRow[]
}) {
  const copy = COPY.plan.summary
  const planned = rows.some(row => row.target > 0)
  const widest = planned ? [...rows].sort((a, b) => Math.abs(b.drift) - Math.abs(a.drift))[0] : undefined
  const buys = rows.reduce((sum, row) => sum + Math.max(-row.move, 0), 0)
  const sells = rows.reduce((sum, row) => sum + Math.max(row.move, 0), 0)
  const next = goals.filter(item => item.progress < 100).sort((a, b) => (a.yearsLeft ?? 99) - (b.yearsLeft ?? 99))[0]
  const cash = data.allocation.find(slice => slice.name === CASH_CLASS)?.value ?? 0
  const kept = checks.filter(check => !check.breaches.length).length

  const figures = [
    { hint: copy.valueHint(euro(cash)), label: copy.value, text: euro(data.total) },
    {
      hint: kept === checks.length ? copy.rulesKept : copy.rulesBroken(checks.length - kept),
      label: copy.rules,
      text: `${kept} / ${checks.length}`
    },
    {
      hint: widest ? copy.driftHint(widest.name, COPY.plan.allocation.points(widest.drift)) : copy.noTargets,
      label: copy.move,
      text: planned ? euro(Math.max(buys, sells)) : '—'
    },
    { hint: next?.goal.name ?? copy.noGoal, label: copy.goal, text: next ? percent(next.progress) : '—' }
  ]

  return (
    <dl className="m-0 grid grid-cols-2 gap-x-6 gap-y-3.5 @2xl/pf:grid-cols-4">
      {figures.map(figure => (
        <div className={FIGURE} key={figure.label}>
          <dt className={LABEL}>{figure.label}</dt>
          <dd className="m-0 text-[1.125rem] font-medium tracking-[-0.01em] tabular-nums text-(--ui-text-primary)">
            {figure.text}
          </dd>
          <dd className={cn('m-0 truncate text-[0.71875rem]', MUTED)}>{figure.hint}</dd>
        </div>
      ))}
    </dl>
  )
}

function PlanBody({
  data,
  plan,
  variants
}: {
  data: PortfolioDashboard
  plan: PortfolioPlan
  /** The variant's switch, at the head of the page's first card. */
  variants: ReactNode
}) {
  const copy = COPY.plan
  const [draft, setDraft] = useState<InvestmentPlan | null>(null)
  const save = useSavePlan(data.variant, () => setDraft(null))
  const shown = draft ?? plan.plan
  const editing: Editing | null = draft ? { draft, onChange: setDraft } : null
  const rows = classRows(shown, data, plan.classes, Boolean(draft))

  const status =
    plan.saved && plan.plan.updated
      ? copy.updated(dateLabel(plan.plan.updated), plan.plan.updated_by || '—')
      : copy.unsaved

  const checks = ruleChecks(shown, data, rows)
  const goals = goalProgress(shown.goals, data.total, new Date(), shown.profile)

  return (
    <>
      <section className={cn(CARD, CARD_PAD, 'gap-3.5')} data-portfolio-plan-summary="">
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <div className="flex flex-wrap items-center gap-3">
            {variants}
            <span className={cn('text-[0.75rem]', MUTED)} role="status">
              {status}
            </span>
          </div>
          {draft ? (
            <div className="flex gap-2">
              <Button onClick={() => setDraft(null)} size="sm" variant="ghost">
                {COPY.lists.cancel}
              </Button>
              <Button disabled={save.isPending} onClick={() => save.mutate(draft)} size="sm">
                {save.isPending ? copy.saving : copy.save}
              </Button>
            </div>
          ) : (
            <button className={BTN} onClick={() => setDraft(structuredClone(plan.plan))} type="button">
              <Codicon name="edit" size="0.875rem" />
              {copy.edit}
            </button>
          )}
        </div>
        <PlanSummary checks={checks} data={data} goals={goals} rows={rows} />
      </section>
      <div className={COLUMNS}>
        <div className={STACK}>
          <AllocationCard editing={editing} rows={rows} sum={targetSum(shown)} />
          <ContributionCard plan={shown} rows={rows} total={data.total} />
          <ProjectionCard goals={shown.goals} profile={shown.profile} total={data.total} />
          <GoalsCard editing={editing} progress={goals} />
          <ThesisCard editing={editing} thesis={shown.thesis} />
        </div>
        <div className={STACK}>
          <ProfileCard editing={editing} profile={shown.profile} total={data.total} />
          <RulesCard checks={checks} editing={editing} plan={shown} />
          {!draft && <PlanAskCard data={data} plan={plan} rows={rows} />}
        </div>
      </div>
      <p className={cn('m-0 text-[0.6875rem] leading-relaxed break-all', MUTED)}>{copy.footer(plan.file)}</p>
    </>
  )
}

export function PlanSection() {
  const copy = COPY.plan
  const [variant, setVariant] = useState('')
  const dashboard = useQuery({ queryFn: () => fetchDashboard(variant), queryKey: portfolioKey(variant) })
  const chosen = dashboard.data?.variant ?? ''

  const plan = useQuery({
    enabled: dashboard.isSuccess,
    queryFn: () => fetchPlan(chosen),
    queryKey: planKey(chosen),
    // The team may write the plan file from a chat; follow it while the page is open.
    refetchInterval: 20_000
  })

  if (dashboard.isLoading || plan.isLoading) {
    return <EmptyState className="min-h-[60vh]" title={copy.loading} />
  }

  if (!dashboard.data || !plan.data) {
    const error = dashboard.error ?? plan.error

    return (
      <EmptyState
        className="min-h-[60vh]"
        description={error instanceof Error ? error.message : undefined}
        title={copy.loadFailed}
      />
    )
  }

  return (
    <PlanBody
      data={dashboard.data}
      key={chosen}
      plan={plan.data}
      variants={<VariantSwitch onSelect={setVariant} value={chosen} variants={dashboard.data.variants} />}
    />
  )
}
