/**
 * Projects-View web resource · core logic excerpts
 * ------------------------------------------------
 * Taken unchanged from the ~25,700-line single-page app that runs inside the
 * Project Module model-driven app. The full web resource is not published:
 * it contains environment-specific endpoints.
 *
 * Shown here: progress roll-up, milestone status, delay detection,
 * dependency validation and role-based access.
 */

// ── Progress ────────────────────────────────────────────────────────────────

/** Average task progress, clamped to 0–100. */
function calculateAverageTaskProgress(tasks) {
  const values = (tasks || []).map((t) => {
    const parsed = Number(t?.hx_progress);
    const safe = Number.isFinite(parsed) ? parsed : 0;
    return Math.max(0, Math.min(100, safe));
  });
  if (!values.length) return 0;
  const total = values.reduce((sum, v) => sum + v, 0);
  return Math.round(total / values.length);
}

/** A task is delayed when its service level says so. */
function isTaskDelayed(task) {
  if (!task) return false;
  return (
    normalizeServiceLevel(
      task.hx_servicelevel ||
        task["hx_servicelevel@OData.Community.Display.V1.FormattedValue"],
    ) === "delayed"
  );
}

/** Milestone status from its ACTIVE tasks; cancelled work never skews progress. */
function getMilestoneStatus(m) {
  const tasksForM = allTasks.filter(
    (t) =>
      normalizeGuid(t._hx_relatedmilestone_value) ===
      normalizeGuid(m.projm_milestonesid),
  );
  // Cancelled tasks are kept in tasksForM for historical/reference display,
  // but must be excluded from progress, "done", and delayed-count math.
  const activeTasksForM = tasksForM.filter((t) => !isTaskCancelled(t));
  const prog = calculateAverageTaskProgress(activeTasksForM);
  const done = activeTasksForM.length > 0 && prog === 100;
  const cancelled = isMilestoneCancelled(m);
  // A milestone whose tasks are ALL cancelled has nothing left to
  // contribute to progress — treat it as excluded, same as an
  // explicitly Cancelled milestone.
  const excludedFromProgress =
    cancelled || (tasksForM.length > 0 && activeTasksForM.length === 0);
  const delayedCount = activeTasksForM.filter(isTaskDelayed).length;
  return {
    tasksForM,
    activeTasksForM,
    prog,
    done,
    cancelled,
    excludedFromProgress,
    delayedCount,
    statusKey: cancelled
      ? "cancelled"
      : delayedCount > 0
        ? "delayed"
        : done
          ? "done"
          : "inprogress",
  };
}

// ── Planning rules ──────────────────────────────────────────────────────────

/** A dependent task cannot start before the task it depends on. */
function getDependentTaskStartDateError(dependentTaskId, startDateStr) {
  if (!dependentTaskId || !startDateStr) return null;
  const mainTask = (allTasks || []).find(
    (t) => normalizeGuid(t.hx_tasksid) === normalizeGuid(dependentTaskId),
  );
  if (!mainTask || !mainTask.hx_startdate) return null;
  const mainStart = new Date(mainTask.hx_startdate);
  const thisStart = new Date(startDateStr + "T00:00:00Z");
  if (thisStart < mainStart) {
    return `This task's Baseline Start Date must be on or after its main task's ("${mainTask.hx_tasktitle || "Untitled"}") Baseline Start Date (${mainStart.toLocaleDateString()}).`;
  }
  return null;
}

// ── Access control ──────────────────────────────────────────────────────────

/** Module admins and project managers edit everything; others only their own tasks. */
function canCurrentUserEditTask(task) {
  if (currentUserRoleContext.isModuleAdmin) return true;
  if (canCurrentUserManageCurrentProject()) return true;
  return isCurrentUserTaskAssignee(task);
}

/** Scoped admins may be given read-only access through their project role. */
function isCurrentUserReadOnlyForProject(project) {
  if (!project) return false;
  if (currentUserRoleContext.isModuleAdmin) return false;
  if (isCurrentUserInProjectRole(project)) return false;

  const hasRoleBasedAccess =
    isCurrentUserScopedAdminForProject(project) ||
    currentUserRoleContext.hasProjectRole;
  if (!hasRoleBasedAccess) return false;

  const matching = getMatchingRolesForProject(project);
  if (!matching.length) return false;
  return matching.some((r) => r.dataAccess === PROJECT_DATAACCESS_READONLY);
}

/**
 * Server-side row filter: users only download the projects they may see.
 * (Excerpt: personal involvement + region → BU expansion for scoped admins.)
 */
function getProjectAccessFilterExpression() {
  const involvedFilter = buildODataOrFilter(
    "cr603_projectsid",
    currentUserInvolvedProjectIds,
  );

  // If user specifically clicked "My Projects" tab, we only show personal involvement
  if (currentFilter === "my") {
    return (
      involvedFilter ||
      "cr603_projectsid eq 00000000-0000-0000-0000-000000000000"
    );
  }

  if (currentUserRoleContext.isModuleAdmin) return "";

  const fragments = [];

  // 1. Personal Involvement (Sponsor, Assignee, Stakeholder, etc.)
  if (involvedFilter) fragments.push(`(${involvedFilter})`);

  // 2. Administrative Scope (Based on Role Level)
  if (currentUserRoleContext.isAdmin) {
    // Collect all applicable BU IDs (direct + expanded from regions)
    const effectiveBuIds = new Set(currentUserRoleContext.buIds || []);
    if (currentUserRoleContext.regionIds.length > 0) {
      (allBusinessUnits || []).forEach((bu) => {
        const buRegionId = normalizeGuid(bu._cr603_region_value);
        if (buRegionId && currentUserRoleContext.regionIds.includes(buRegionId)) {
          effectiveBuIds.add(normalizeGuid(bu.businessunitid));
        }
      });
    }
    /* … BU and department fragments are added the same way … */
  }
  /* … */
}
