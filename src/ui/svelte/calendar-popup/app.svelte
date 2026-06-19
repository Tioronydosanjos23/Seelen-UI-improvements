<script lang="ts">
  import { globalState } from "./state.svelte";
  import { Widget } from "@seelen-ui/lib";
  import Icon from "libs/ui/svelte/components/Icon/Icon.svelte";
  import moment from "moment";

  const today = moment();

  const momentLang = $derived(globalState.momentLang);

  // svelte-ignore state_referenced_locally
  let date = $state(moment().locale(momentLang));
  // svelte-ignore state_referenced_locally
  let selectedDate = $state(moment().locale(momentLang));
  $effect(() => {
    date = moment().locale(momentLang);
    selectedDate = moment().locale(momentLang);
  });

  const weekDays = $derived.by(() => {
    const weekStart = date.clone().startOf("week");
    return Array.from({ length: 7 }, (_, i) => weekStart.clone().add(i, "days").format("dd"));
  });

  function handlePrevious() {
    const newDate = date.clone().add(-1, globalState.viewMode === "month" ? "months" : "years");
    date = newDate;
  }

  function handleNext() {
    const newDate = date.clone().add(1, globalState.viewMode === "month" ? "months" : "years");
    date = newDate;
  }

  function handleToday() {
    date = moment().locale(momentLang);
    selectedDate = moment().locale(momentLang);
  }

  function toggleViewMode() {
    globalState.viewMode = globalState.viewMode === "month" ? "year" : "month";
  }

  function handleDateSelect(day: moment.Moment) {
    selectedDate = day.clone();
    date = day.clone();
  }

  function handleMonthSelect(month: moment.Moment) {
    date = month;
    globalState.viewMode = "month";
  }

  function handleWheel(e: WheelEvent) {
    e.preventDefault();
    e.stopPropagation();

    const isUp = e.deltaY < 0;
    date = date.clone().add(isUp ? 1 : -1, globalState.viewMode === "month" ? "months" : "years");
  }

  // Month view data
  const monthViewData = $derived.by(() => {
    const startOfMonth = date.clone().startOf("month");
    const endOfMonth = date.clone().endOf("month");
    const startDate = startOfMonth.clone().startOf("week");
    const endDate = endOfMonth.clone().endOf("week");

    const weeks: moment.Moment[][] = [];
    let currentWeek: moment.Moment[] = [];
    let currentDate = startDate.clone();

    while (currentDate.isSameOrBefore(endDate, "day")) {
      currentWeek.push(currentDate.clone());
      if (currentWeek.length === 7) {
        weeks.push(currentWeek);
        currentWeek = [];
      }
      currentDate.add(1, "day");
    }

    return weeks;
  });

  // Year view data
  const yearViewData = $derived.by(() => {
    const months: moment.Moment[] = [];

    for (let i = 0; i < 12; i++) {
      months.push(date.clone().month(i).startOf("month"));
    }

    return months;
  });

  $effect(() => {
    Widget.getCurrent().ready();
  });

  function handleError(error: unknown) {
    console.error("[Calendar Popup]", error);
  }
</script>

<svelte:boundary onerror={handleError}>
  {#snippet failed(error)}
    <div style="display:flex;align-items:center;justify-content:center;height:100vh;font-family:system-ui;color:var(--color-gray-700,#444);background:var(--color-gray-50,#fafafa);text-align:center;padding:2rem;">
      <div>
        <div style="font-size:2rem;margin-bottom:1rem;">⚠️</div>
        <h2 style="font-size:1rem;font-weight:600;margin-bottom:0.5rem;">Calendar Popup Error</h2>
        <p style="font-size:0.8rem;color:var(--color-gray-500,#888);">{error.message}</p>
    </div>
  </div>
</div>
</svelte:boundary>
    </div>

    {#if globalState.viewMode === "month"}
      <!-- Month View -->
      <div class="calendar-month-view">
        <div class="calendar-weekdays">
          {#each weekDays as day}
            <div class="calendar-weekday">{day}</div>
          {/each}
        </div>

        <div class="calendar-days">
          {#each monthViewData as week}
            <div class="calendar-week">
              {#each week as day}
                {@const isToday = day.isSame(today, "day")}
                {@const isSelected = day.isSame(selectedDate, "day")}
                {@const isOffMonth = day.month() !== date.month()}
                <div
                  class="calendar-cell"
                  class:calendar-cell-today={isToday}
                  class:calendar-cell-selected={isSelected}
                  class:calendar-cell-off-month={isOffMonth}
                  onclick={() => handleDateSelect(day)}
                  onkeydown={(e) => e.key === "Enter" && handleDateSelect(day)}
                  role="button"
                  tabindex="0"
                >
                  {day.format("D")}
                </div>
              {/each}
            </div>
          {/each}
        </div>
      </div>
    {:else}
      <!-- Year View -->
      <div class="calendar-year-view">
        {#each yearViewData as month}
          {@const isCurrentMonth = month.isSame(today, "month")}
          <div
            class="calendar-month-cell"
            class:calendar-month-cell-current={isCurrentMonth}
            onclick={() => handleMonthSelect(month)}
            onkeydown={(e) => e.key === "Enter" && handleMonthSelect(month)}
            role="button"
            tabindex="0"
          >
            {month.format("MMMM")}
          </div>
        {/each}
      </div>
    {/if}
  </div>
</div>
