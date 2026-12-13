'use client';

import { formatBRL, formatDate, monthKeyToDate, monthPeriod, type MonthKey } from '@repo/shared';
import type { UseQueryResult } from '@tanstack/react-query';
import Link from 'next/link';

import type { DashboardDaily } from '@/domains/dashboard/services/dashboard';
import {
  buildSpendingCalendar,
  dayLabel,
  dayTooltip,
  type CalendarDay,
  type IntensityLevel,
} from '@/domains/dashboard/utils/spending-calendar';
import { dayStatementHref } from '@/domains/dashboard/utils/statement-links';
import { Button } from '@/shared/components/Button';
import { cn } from '@/shared/utils/cn';

type SpendingCalendarProps = {
  query: UseQueryResult<DashboardDaily>;
  // Contas que a visão geral resolveu; vazio = todas
  accountIds: string[];
  currentMonth: MonthKey;
  isDesktop: boolean;
};

const TITLE = 'Gastos por dia';
const WEEKDAYS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];

const LEVEL_CLASSES: Record<IntensityLevel, string> = {
  0: 'border border-surface-active bg-paper text-ink',
  1: 'bg-ink/6 text-ink',
  2: 'bg-ink/16 text-ink',
  3: 'bg-ink/32 text-ink',
  4: 'bg-ink/62 text-paper',
};
const FUTURE_CLASSES = 'border border-dashed border-line bg-paper text-muted';
const LEGEND_LEVELS: IntensityLevel[] = [0, 1, 2, 3, 4];

// Intensidade de cada dia pelo gasto; carregando e erro ficam no espaço do widget
export function SpendingCalendar({
  query,
  accountIds,
  currentMonth,
  isDesktop,
}: SpendingCalendarProps) {
  const daily = query.data;
  const calendar = daily ? buildSpendingCalendar(daily) : null;
  const statementMonth = monthPeriod(monthKeyToDate(currentMonth));

  return (
    <section
      aria-labelledby="spending-calendar-title"
      className={cn(
        'flex min-w-0 flex-col bg-paper',
        isDesktop ? 'flex-[1_1_340px] gap-3.5 px-8 py-6' : 'gap-3 border-b border-line px-5 py-6',
      )}
    >
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="spending-calendar-title" className="type-section-title">
          {TITLE}
        </h2>
        {calendar?.average != null && (
          <span className="text-[13px] text-muted">
            {isDesktop ? 'Média' : 'média'} {formatBRL(calendar.average, { withCents: false })}
          </span>
        )}
      </div>

      {query.isError ? (
        <div role="alert" className="flex flex-col items-start gap-3">
          <p className="type-body">Não foi possível carregar os gastos por dia.</p>
          <Button onClick={() => void query.refetch()}>Tentar de novo</Button>
        </div>
      ) : daily && calendar ? (
        <>
          <table
            className={cn(
              '-m-1 w-[calc(100%+0.5rem)] table-fixed border-separate border-spacing-1 font-mono',
              isDesktop ? 'text-xs' : 'text-[11px]',
            )}
          >
            <thead>
              <tr>
                {WEEKDAYS.map((weekday) => (
                  <th
                    key={weekday}
                    scope="col"
                    abbr={weekday}
                    className={cn(
                      'p-0 pb-2.5 font-normal text-muted',
                      isDesktop ? 'text-left' : 'text-center',
                    )}
                  >
                    {isDesktop ? weekday.slice(0, 3) : weekday.charAt(0).toUpperCase()}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {calendar.weeks.map((week) => (
                <tr key={week.find(Boolean)?.date}>
                  {week.map((day, column) => (
                    <td key={day?.date ?? `empty-${column}`} className="group relative h-10 p-0">
                      {day && (
                        <DayCell
                          day={day}
                          column={column}
                          isDesktop={isDesktop}
                          href={dayStatementHref({ date: day.date, accountIds }, statementMonth)}
                        />
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>

          <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs text-muted">
            <span>
              {daily.peak
                ? `Pico: ${formatDate(daily.peak.date, 'numericDayMonth')} · ${daily.peak.description}`
                : !calendar.hasExpense &&
                  `Nenhuma despesa em ${formatDate(monthKeyToDate(daily.month), 'month')}.`}
            </span>
            <span aria-hidden="true" className="flex items-center gap-[3px]">
              menos
              {LEGEND_LEVELS.map((level) => (
                <span
                  key={level}
                  data-testid="calendar-legend-level"
                  className={cn('size-3 border border-surface-active', LEVEL_CLASSES[level])}
                />
              ))}
              mais
            </span>
          </div>
        </>
      ) : (
        <p role="status" className="type-body text-muted">
          Carregando gastos por dia…
        </p>
      )}
    </section>
  );
}

function DayCell({
  day,
  column,
  isDesktop,
  href,
}: {
  day: CalendarDay;
  column: number;
  isDesktop: boolean;
  href: string;
}) {
  const className = cn(
    'box-border block h-10',
    isDesktop ? 'px-1.5 py-1' : 'px-[5px] py-[3px]',
    day.level === null ? FUTURE_CLASSES : LEVEL_CLASSES[day.level],
  );
  const content = (
    <>
      <span aria-hidden="true">{day.day}</span>
      <span className="sr-only">{dayLabel(day)}</span>
    </>
  );

  return (
    <>
      {day.amount > 0 ? (
        <Link
          href={href}
          data-level={day.level ?? 'future'}
          className={cn('focus-ring', className)}
        >
          {content}
        </Link>
      ) : (
        <span data-level={day.level ?? 'future'} className={className}>
          {content}
        </span>
      )}
      {isDesktop && (
        // Decorativo: o leitor de tela já ouve o mesmo texto no sr-only
        <span
          aria-hidden="true"
          data-testid="calendar-tooltip"
          className={cn(
            'pointer-events-none absolute bottom-full z-10 mb-1 hidden border border-line bg-paper px-2 py-1 text-xs whitespace-nowrap text-ink group-focus-within:block group-hover:block',
            column < 4 ? 'left-0' : 'right-0',
          )}
        >
          {dayTooltip(day)}
        </span>
      )}
    </>
  );
}
