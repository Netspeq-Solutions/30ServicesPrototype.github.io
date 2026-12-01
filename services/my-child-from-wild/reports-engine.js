/**
 * STAGE 06: REPORTS & REPORTING ENGINE
 * Service: My Child from Wild
 * Department: Forest and Environment Department, Government of Sikkim
 * Location: Himalayan Zoological Park, Bulbuley, Gangtok, Sikkim
 *
 * Reads live records directly from WildlifeData (Tickets, Adoptions, Special Requests,
 * Daily Expenses, Certificates, Masters). Zero separate reporting dataset.
 * Enforces role-based permissions (Zoo Admin & Read-Only Department Admin only).
 */

(function (window) {
  'use strict';

  const ALLOWED_ROLES = {
    'zoo-admin': {
      id: 'zoo-admin',
      label: 'Zoo Admin',
      badgeClass: 'bg-warning text-dark',
      officerName: 'Dr. T. Norbu',
      designation: 'Curator & Zoo Administrative Officer',
      office: 'Himalayan Zoological Park, Bulbuley, Gangtok',
      dashboardUrl: 'dashboard-zoo-admin.html',
      readOnly: false,
      scopeLabel: 'Operational Reporting — Himalayan Zoological Park'
    },
    'dept-admin': {
      id: 'dept-admin',
      label: 'Department Admin (Read-Only)',
      badgeClass: 'text-white',
      badgeStyle: 'background-color: #6d28d9;',
      officerName: 'Karma Loday Bhutia',
      designation: 'Chief Conservator of Forests (Wildlife) & HoD',
      office: 'Forest and Environment Department, Government of Sikkim',
      dashboardUrl: 'dashboard-dept-admin.html',
      readOnly: true,
      scopeLabel: 'Consolidated Executive Monitoring (Read-Only)'
    }
  };

  const REPORT_DEFINITIONS = [
    {
      id: 'ticket_booking',
      shortTitle: '1. Ticket Booking & Visitor',
      title: 'Ticket Booking & Visitor Report',
      description: 'Ticket booking records, visitor headcounts, nationality, channel, parking, and gate verification status.',
      dateLabel: 'Booking Date',
      icon: 'bi-ticket-perforated'
    },
    {
      id: 'ticket_collection',
      shortTitle: '2. Ticket Collection',
      title: 'Ticket Collection Report',
      description: 'Confirmed zoo admission revenue and payment-mode collection breakdown (paid transactions only).',
      dateLabel: 'Collection / Booking Date',
      icon: 'bi-cash-coin'
    },
    {
      id: 'animal_adoption',
      shortTitle: '3. Animal Adoption & Donation',
      title: 'Animal Adoption & Donation Report',
      description: 'Wildlife guardianship sponsorships, contribution amounts, payment status, certificates, and message review status.',
      dateLabel: 'Contribution Date',
      icon: 'bi-heart'
    },
    {
      id: 'special_request',
      shortTitle: '4. Special Request',
      title: 'Special Request Report',
      description: 'Special Request submissions, configured categories, target animals/activities, contributions, and message status.',
      dateLabel: 'Request Date',
      icon: 'bi-stars'
    },
    {
      id: 'sponsor_wall',
      shortTitle: '5. Donor Message & Sponsor Wall',
      title: 'Donor Message & Sponsor Wall Report',
      description: 'Contribution-linked public messages with moderation status and Sponsor Wall publication status.',
      dateLabel: 'Submission Date',
      icon: 'bi-trophy'
    },
    {
      id: 'daily_expense',
      shortTitle: '6. Daily Expense',
      title: 'Daily Expense Report',
      description: 'Daily animal feed, veterinary, enclosure enrichment, and sanctuary maintenance vouchers recorded by Zoo Admin.',
      dateLabel: 'Expense Date',
      icon: 'bi-receipt-cutoff'
    },
    {
      id: 'fund_utilisation',
      shortTitle: '7. Fund Collection & Utilisation',
      title: 'Fund Collection & Utilisation Report',
      description: 'Consolidated Donor Fund Source vs. Ticket Collection inflows, recorded expenses, unallocated expenses, and balance.',
      dateLabel: 'Transaction / Voucher Date',
      icon: 'bi-bank'
    }
  ];

  // Utility helpers
  function isPaidStatus(record) {
    if (!record) return false;
    if (window.WildlifeData && typeof WildlifeData.isEligibleForCertificate === 'function') {
      return WildlifeData.isEligibleForCertificate('adoption', record);
    }
    const p = String(record.paymentStatus || '').trim().toLowerCase();
    const s = String(record.status || '').trim().toLowerCase();
    const bad = ['rejected', 'cancelled', 'canceled', 'failed', 'payment failed', 'pending payment', 'unpaid', 'draft'];
    if (bad.includes(p) || bad.includes(s)) return false;
    return ['paid', 'confirmed', 'collected', 'completed', 'verified'].includes(p);
  }

  function isTicketPaid(ticket) {
    if (!ticket) return false;
    const p = String(ticket.paymentStatus || '').trim().toLowerCase();
    const s = String(ticket.status || '').trim().toLowerCase();
    if (['failed', 'unpaid', 'pending', 'pending payment', 'cancelled', 'rejected'].includes(p)) return false;
    if (['failed', 'cancelled', 'payment failed'].includes(s)) return false;
    return ['paid', 'confirmed', 'collected', 'completed', 'verified'].includes(p);
  }

  function inDateRange(dateStr, fromDate, toDate) {
    if (!dateStr) return (!fromDate && !toDate);
    const d = String(dateStr).slice(0, 10);
    if (fromDate && d < fromDate) return false;
    if (toDate && d > toDate) return false;
    return true;
  }

  function getTicketVisitorCount(t) {
    return (Number(t.adults) || 0) + (Number(t.children) || 0) + (Number(t.students) || 0) + (Number(t.under5) || 0);
  }

  function getTicketNationality(t) {
    const raw = String(t.visitorCategory || t.nationality || '').trim().toLowerCase();
    if (raw.includes('foreign') || raw.includes('international')) return 'Foreign';
    return 'Indian';
  }

  function getTicketChannelLabel(t) {
    const raw = String(t.bookingChannel || '').trim().toLowerCase();
    if (raw.includes('agent') || raw.includes('agency')) return 'Authorized Travel Agency Group';
    return 'Individual / Family Visit';
  }

  function getTicketSource(t) {
    const ch = String(t.channel || '').trim().toLowerCase();
    if (ch.includes('counter') || ch.includes('gate') || ch.includes('operator')) return 'Operator';
    return 'Citizen';
  }

  function classifyTicketPaymentBucket(t) {
    const mode = String(t.paymentMode || '').toLowerCase();
    const src = getTicketSource(t);
    if (src === 'Operator' && mode.includes('cash') && !mode.includes('upi')) return 'cash_counter';
    if (mode.includes('upi') || mode.includes('qr') || mode.includes('googlepay') || mode.includes('phonepe')) return 'qr_upi';
    if (mode.includes('cash')) return 'cash_counter';
    return 'online';
  }

  function getContributionSource(record) {
    const ch = String(record.channel || '').trim().toLowerCase();
    if (ch.includes('assisted') || ch.includes('office') || ch.includes('walk-in') || ch.includes('counter') || ch.includes('csr')) {
      return 'Zoo Admin Assisted / Office / Walk-In / CSR';
    }
    return 'Citizen';
  }

  function parseSpecies(animalName, animalId) {
    if (window.WildlifeData && animalId) {
      const idInfo = WildlifeData.getAnimalIdentification ? WildlifeData.getAnimalIdentification(animalId) : null;
      if (idInfo && idInfo.species) return idInfo.species;
    }
    const m = String(animalName || '').match(/\(([^)]+)\)/);
    return m ? m[1].trim() : '';
  }

  function inferTargetAnimalName(req) {
    const txt = `${req.targetAnimalId || ''} ${req.animalTarget || ''} ${req.proposedName || ''}`.toLowerCase();
    if (txt.includes('red-panda') || txt.includes('red panda') || txt.includes('panda')) return 'Red Panda';
    if (txt.includes('snow-leopard') || txt.includes('snow leopard') || txt.includes('snow cub')) return 'Snow Leopard';
    if (txt.includes('black-bear') || txt.includes('black bear') || txt.includes('bear')) return 'Himalayan Black Bear';
    if (txt.includes('tibetan-wolf') || txt.includes('wolf')) return 'Tibetan Wolf';
    if (txt.includes('blue-sheep') || txt.includes('blue sheep') || txt.includes('bharal')) return 'Bharal / Blue Sheep';
    if (txt.includes('blood-pheasant') || txt.includes('pheasant')) return 'Blood Pheasant';
    return 'General / Non-Animal Target';
  }

  function classifyExpenseFundSource(exp) {
    const raw = String(exp.donorFundSource || exp.fundSource || '').trim();
    if (!raw) return { bucket: 'unallocated', label: 'Unallocated / Source Not Recorded' };
    const low = raw.toLowerCase();
    if (low.includes('ticket') || low.includes('gate')) {
      return { bucket: 'ticket', label: 'Ticket Collection' };
    }
    if (low.includes('adoption') || low.includes('donor') || low.includes('csr') || low.includes('special')) {
      return { bucket: 'donor', label: 'Donor Fund Source' };
    }
    return { bucket: 'unallocated', label: 'Unallocated / Source Not Recorded' };
  }

  function formatINR(num) {
    const n = Number(num) || 0;
    return '₹' + n.toLocaleString('en-IN');
  }

  function escapeCsvCell(val) {
    const s = String(val == null ? '' : val);
    if (/[",\r\n]/.test(s)) {
      return '"' + s.replace(/"/g, '""') + '"';
    }
    return s;
  }

  function uniqueSorted(arr) {
    return Array.from(new Set(arr.filter(Boolean))).sort((a, b) => String(a).localeCompare(String(b)));
  }

  const WildlifeReportsEngine = {
    getRoleMeta: function (roleId) {
      return ALLOWED_ROLES[String(roleId || '').toLowerCase()] || null;
    },

    isRoleAuthorised: function (roleId) {
      return Boolean(this.getRoleMeta(roleId));
    },

    getReportDefinitions: function () {
      return REPORT_DEFINITIONS.slice();
    },

    getReportDefinition: function (reportId) {
      return REPORT_DEFINITIONS.find(r => r.id === reportId) || REPORT_DEFINITIONS[0];
    },

    /**
     * Dynamically derive filter dropdown options from live WildlifeData masters and records
     */
    getDynamicFilterOptions: function () {
      const tickets = window.WildlifeData ? WildlifeData.getTickets() : [];
      const adoptions = window.WildlifeData ? WildlifeData.getAdoptions() : [];
      const requests = window.WildlifeData ? WildlifeData.getSpecialRequests() : [];
      const expenses = window.WildlifeData ? WildlifeData.getExpenses() : [];
      const adoptionMasters = window.WildlifeData ? WildlifeData.getAdoptionMasters() : { animals: [] };
      const reqMasters = window.WildlifeData ? WildlifeData.getSpecialRequestMasters() : [];

      const animals = (adoptionMasters.animals || []).map(a => ({
        id: a.id,
        name: a.name,
        commonName: a.name.split('(')[0].trim(),
        species: parseSpecies(a.name, a.id)
      }));

      const durationsSet = new Set();
      (adoptionMasters.animals || []).forEach(a => {
        (a.durations || []).forEach(d => { if (d.label) durationsSet.add(d.label); });
      });
      adoptions.forEach(a => { if (a.durationLabel) durationsSet.add(a.durationLabel); });

      const allDates = [
        ...tickets.map(t => t.bookingDate),
        ...adoptions.map(a => a.applicationDate),
        ...requests.map(r => r.requestDate),
        ...expenses.map(e => e.expenseDate)
      ].filter(Boolean);
      const years = uniqueSorted(allDates.map(d => String(d).slice(0, 4)));

      return {
        ticketPaymentStatuses: uniqueSorted(tickets.map(t => t.paymentStatus || 'Paid')),
        ticketPaymentModes: uniqueSorted(tickets.map(t => t.paymentMode)),
        ticketStatuses: uniqueSorted(tickets.map(t => t.status)),
        animals: animals,
        species: uniqueSorted(animals.map(a => a.species)),
        adoptionDurations: Array.from(durationsSet),
        adoptionDonorTypes: uniqueSorted(adoptions.map(a => a.donorType || 'Individual Citizen')),
        adoptionPaymentStatuses: uniqueSorted(adoptions.map(a => a.paymentStatus || 'Paid')),
        requestTypes: (reqMasters || []).map(m => ({ id: m.id, label: m.label })),
        requestStatuses: uniqueSorted(requests.map(r => r.status)),
        requestPaymentStatuses: uniqueSorted(requests.map(r => r.paymentStatus || 'Paid')),
        targetAnimals: uniqueSorted([...animals.map(a => a.commonName), 'General / Non-Animal Target']),
        expenseCategories: uniqueSorted(expenses.map(e => e.category)),
        expenseFundSources: uniqueSorted([...expenses.map(e => e.donorFundSource || 'Unallocated / Source Not Recorded')]),
        years: years.length ? years : [String(new Date().getFullYear())]
      };
    },

    /**
     * Execute selected report with filters and return complete structured dataset
     */
    runReport: function (reportId, filters, roleId) {
      if (!this.isRoleAuthorised(roleId)) {
        return { error: true, message: 'Unauthorised role for operational or departmental reports.' };
      }

      const f = filters || {};
      if (f.fromDate && f.toDate && f.fromDate > f.toDate) {
        return { error: true, validationError: true, message: 'From Date cannot be later than To Date.' };
      }

      switch (reportId) {
        case 'ticket_booking':
          return this._buildTicketBookingReport(f);
        case 'ticket_collection':
          return this._buildTicketCollectionReport(f);
        case 'animal_adoption':
          return this._buildAnimalAdoptionReport(f);
        case 'special_request':
          return this._buildSpecialRequestReport(f);
        case 'sponsor_wall':
          return this._buildSponsorWallReport(f);
        case 'daily_expense':
          return this._buildDailyExpenseReport(f);
        case 'fund_utilisation':
          return this._buildFundUtilisationReport(f, roleId);
        default:
          return this._buildTicketBookingReport(f);
      }
    },

    // =========================================================================
    // 1. TICKET BOOKING & VISITOR REPORT
    // =========================================================================
    _buildTicketBookingReport: function (f) {
      const all = window.WildlifeData ? WildlifeData.getTickets() : [];
      const rows = all.filter(t => {
        if (!inDateRange(t.bookingDate, f.fromDate, f.toDate)) return false;
        if (f.visitDate && String(t.visitDate || '').slice(0, 10) !== f.visitDate) return false;
        if (f.nationality && f.nationality !== 'all' && getTicketNationality(t) !== f.nationality) return false;
        if (f.channelType && f.channelType !== 'all' && getTicketChannelLabel(t) !== f.channelType) return false;
        if (f.bookingSource && f.bookingSource !== 'all' && getTicketSource(t) !== f.bookingSource) return false;
        if (f.paymentStatus && f.paymentStatus !== 'all' && String(t.paymentStatus || 'Paid') !== f.paymentStatus) return false;
        if (f.paymentMode && f.paymentMode !== 'all' && String(t.paymentMode || '') !== f.paymentMode) return false;
        if (f.ticketStatus && f.ticketStatus !== 'all' && String(t.status || '') !== f.ticketStatus) return false;
        const hasParking = Boolean(t.parkingDetails);
        if (f.parkingRequired === 'Yes' && !hasParking) return false;
        if (f.parkingRequired === 'No' && hasParking) return false;
        return true;
      });

      let totalVisitors = 0;
      let indianVisitors = 0;
      let foreignVisitors = 0;
      let paidBookings = 0;
      let unpaidBookings = 0;

      rows.forEach(t => {
        const count = getTicketVisitorCount(t);
        totalVisitors += count;
        if (getTicketNationality(t) === 'Foreign') foreignVisitors += count;
        else indianVisitors += count;
        if (isTicketPaid(t)) paidBookings++;
        else unpaidBookings++;
      });

      return {
        reportId: 'ticket_booking',
        totalInScope: all.length,
        matchedCount: rows.length,
        kpis: [
          { label: 'Total Bookings', value: rows.length, sub: 'Matching filter criteria', accent: 'text-dark' },
          { label: 'Total Visitors', value: totalVisitors, sub: 'Combined headcount', accent: 'text-primary' },
          { label: 'Indian Visitors', value: indianVisitors, sub: 'Domestic visitors', accent: 'text-success' },
          { label: 'Foreign Visitors', value: foreignVisitors, sub: 'International visitors', accent: 'text-info' },
          { label: 'Paid Bookings', value: paidBookings, sub: `Unpaid / Pending: ${unpaidBookings}`, accent: 'text-success' }
        ],
        columns: ['Ticket / Booking No.', 'Visitor / Agent Name', 'Visit Date', 'Visitor Count', 'Payment Status', 'Ticket Status'],
        rows: rows.map(t => {
          const chLabel = getTicketChannelLabel(t);
          const isAgent = chLabel === 'Authorized Travel Agency Group';
          const count = getTicketVisitorCount(t);
          return {
            id: t.ticketNo,
            detailType: 'ticket',
            cells: [
              { html: `<strong class="font-monospace text-primary">${t.ticketNo}</strong><div class="small text-muted" style="font-size:0.72rem;">Booked: ${t.bookingDate}</div>`, csv: t.ticketNo },
              { html: `<strong>${t.visitorName}</strong><div class="small text-muted" style="font-size:0.72rem;">${isAgent ? '<span class="badge bg-info-subtle text-info-emphasis border">Agent Name</span>' : 'Visitor Name'} &bull; ${getTicketSource(t)}</div>`, csv: isAgent ? `${t.visitorName} (Agent)` : t.visitorName },
              { html: `<span class="fw-semibold">${t.visitDate}</span>`, csv: t.visitDate },
              { html: `<strong>${count}</strong> <span class="text-muted small">(${t.adults || 0}A, ${t.children || 0}C, ${t.students || 0}S)</span>`, csv: `${count} (${t.adults || 0}A/${t.children || 0}C/${t.students || 0}S)` },
              { html: `<span class="badge ${isTicketPaid(t) ? 'bg-success-subtle text-success border' : 'bg-warning-subtle text-warning-emphasis border'}">${t.paymentStatus || 'Paid'}</span><div class="small text-muted" style="font-size:0.7rem;">${t.paymentMode || ''}</div>`, csv: `${t.paymentStatus || 'Paid'} (${t.paymentMode || ''})` },
              { html: `<span class="badge ${t.status === 'Verified' ? 'bg-primary' : (t.status === 'Valid' ? 'bg-success' : 'bg-secondary')}">${t.status}</span>`, csv: t.status }
            ],
            csvExtra: {
              'Booking Date': t.bookingDate,
              'Nationality': getTicketNationality(t),
              'Visitor Type / Channel': chLabel,
              'Booking Source': getTicketSource(t),
              'Parking': t.parkingDetails || 'None',
              'Amount (INR)': t.totalAmount || 0
            },
            raw: t
          };
        })
      };
    },

    // =========================================================================
    // 2. TICKET COLLECTION REPORT
    // =========================================================================
    _buildTicketCollectionReport: function (f) {
      const all = window.WildlifeData ? WildlifeData.getTickets() : [];
      const rows = all.filter(t => {
        if (!inDateRange(t.bookingDate, f.fromDate, f.toDate)) return false;
        if (f.visitDate && String(t.visitDate || '').slice(0, 10) !== f.visitDate) return false;
        if (f.nationality && f.nationality !== 'all' && getTicketNationality(t) !== f.nationality) return false;
        if (f.channelType && f.channelType !== 'all' && getTicketChannelLabel(t) !== f.channelType) return false;
        if (f.paymentMode && f.paymentMode !== 'all' && String(t.paymentMode || '') !== f.paymentMode) return false;
        if (f.collectionSource && f.collectionSource !== 'all' && getTicketSource(t) !== f.collectionSource) return false;
        if (f.paymentStatus && f.paymentStatus !== 'all' && String(t.paymentStatus || 'Paid') !== f.paymentStatus) return false;
        return true;
      });

      let totalCollection = 0;
      let onlineCollection = 0;
      let cashCounterCollection = 0;
      let qrUpiCollection = 0;
      let paidCount = 0;
      let paidVisitors = 0;

      rows.forEach(t => {
        if (!isTicketPaid(t)) return; // Strict rule: exclude unpaid/failed/pending!
        const amt = Number(t.totalAmount) || 0;
        totalCollection += amt;
        paidCount++;
        paidVisitors += getTicketVisitorCount(t);

        const bucket = classifyTicketPaymentBucket(t);
        if (bucket === 'cash_counter') cashCounterCollection += amt;
        else if (bucket === 'qr_upi') qrUpiCollection += amt;
        else onlineCollection += amt;
      });

      return {
        reportId: 'ticket_collection',
        totalInScope: all.length,
        matchedCount: rows.length,
        kpis: [
          { label: 'Total Ticket Collection', value: formatINR(totalCollection), sub: `${paidCount} paid bookings (${paidVisitors} visitors)`, accent: 'text-success' },
          { label: 'Online (Card / Net Banking)', value: formatINR(onlineCollection), sub: 'Confirmed non-UPI online', accent: 'text-primary' },
          { label: 'QR / UPI Collection', value: formatINR(qrUpiCollection), sub: 'Online & Counter QR/UPI', accent: 'text-info' },
          { label: 'Cash at Counter', value: formatINR(cashCounterCollection), sub: 'Gate counter cash receipts', accent: 'text-dark' }
        ],
        columns: ['Ticket No.', 'Collection Date', 'Visitor / Agent Name', 'Collection Source', 'Payment Mode', 'Collected Amount'],
        rows: rows.map(t => {
          const paid = isTicketPaid(t);
          const chLabel = getTicketChannelLabel(t);
          const isAgent = chLabel === 'Authorized Travel Agency Group';
          return {
            id: t.ticketNo,
            detailType: 'ticket',
            cells: [
              { html: `<strong class="font-monospace text-primary">${t.ticketNo}</strong><div class="small text-muted" style="font-size:0.7rem;">Txn: ${t.txnId || 'N/A'}</div>`, csv: t.ticketNo },
              { html: `${t.bookingDate}<div class="small text-muted" style="font-size:0.7rem;">Visit: ${t.visitDate}</div>`, csv: t.bookingDate },
              { html: `<strong>${t.visitorName}</strong><div class="small text-muted" style="font-size:0.7rem;">${isAgent ? 'Agent Name' : 'Visitor Name'} &bull; ${getTicketVisitorCount(t)} pax</div>`, csv: t.visitorName },
              { html: `<span class="badge bg-light text-dark border">${getTicketSource(t)}</span>`, csv: getTicketSource(t) },
              { html: `<span class="small">${t.paymentMode || 'N/A'}</span>`, csv: t.paymentMode || 'N/A' },
              { html: paid ? `<strong class="text-success">${formatINR(t.totalAmount)}</strong> <span class="badge bg-success-subtle text-success border ms-1" style="font-size:0.65rem;">Paid</span>` : `<span class="text-muted">₹0 (Unpaid)</span>`, csv: paid ? (t.totalAmount || 0) : 0 }
            ],
            csvExtra: {
              'Visit Date': t.visitDate,
              'Payment Status': t.paymentStatus || 'Paid',
              'Transaction Ref': t.txnId || 'N/A',
              'Visitor Count': getTicketVisitorCount(t)
            },
            raw: t
          };
        })
      };
    },

    // =========================================================================
    // 3. ANIMAL ADOPTION & DONATION REPORT
    // =========================================================================
    _buildAnimalAdoptionReport: function (f) {
      const all = window.WildlifeData ? WildlifeData.getAdoptions() : [];
      const rows = all.filter(a => {
        if (!inDateRange(a.applicationDate, f.fromDate, f.toDate)) return false;
        if (f.animalId && f.animalId !== 'all' && a.animalId !== f.animalId) return false;
        const species = parseSpecies(a.animalName, a.animalId);
        if (f.species && f.species !== 'all' && species !== f.species) return false;
        if (f.duration && f.duration !== 'all' && String(a.durationLabel || '') !== f.duration) return false;
        if (f.contributionType && f.contributionType !== 'all' && String(a.donorType || 'Individual Citizen') !== f.contributionType) return false;
        if (f.contributionSource && f.contributionSource !== 'all' && getContributionSource(a) !== f.contributionSource) return false;
        if (f.paymentStatus && f.paymentStatus !== 'all' && String(a.paymentStatus || 'Paid') !== f.paymentStatus) return false;
        const certGen = isPaidStatus(a) && Boolean(a.certificateNo);
        if (f.certificateStatus === 'Generated' && !certGen) return false;
        if (f.certificateStatus === 'Not Generated' && certGen) return false;
        if (f.messageStatus && f.messageStatus !== 'all' && String(a.messageStatus || 'Pending Approval') !== f.messageStatus) return false;
        return true;
      });

      let totalConfirmedAmt = 0;
      let onlineAmt = 0;
      let assistedAmt = 0;
      let certsGenerated = 0;
      let pendingMsgs = 0;

      rows.forEach(a => {
        const paid = isPaidStatus(a);
        if (paid) {
          const amt = Number(a.amount) || 0;
          totalConfirmedAmt += amt;
          if (getContributionSource(a) === 'Citizen') onlineAmt += amt;
          else assistedAmt += amt;
          if (a.certificateNo) certsGenerated++;
        }
        if (paid && (a.messageStatus || 'Pending Approval') === 'Pending Approval') {
          pendingMsgs++;
        }
      });

      return {
        reportId: 'animal_adoption',
        totalInScope: all.length,
        matchedCount: rows.length,
        kpis: [
          { label: 'Total Records', value: rows.length, sub: `Certificates Issued: ${certsGenerated}`, accent: 'text-dark' },
          { label: 'Confirmed Contributions', value: formatINR(totalConfirmedAmt), sub: 'Paid / Confirmed only', accent: 'text-success' },
          { label: 'Online Contributions', value: formatINR(onlineAmt), sub: 'Citizen Portal payments', accent: 'text-primary' },
          { label: 'Assisted / Direct', value: formatINR(assistedAmt), sub: 'Office / Walk-In / CSR', accent: 'text-info' },
          { label: 'Pending Message Reviews', value: pendingMsgs, sub: 'Separate from payment', accent: 'text-warning-emphasis' }
        ],
        columns: ['Adoption Ref', 'Donor Name', 'Animal Name', 'Contribution Amount', 'Payment Status', 'Certificate Status'],
        rows: rows.map(a => {
          const paid = isPaidStatus(a);
          const certGen = paid && Boolean(a.certificateNo);
          const sp = parseSpecies(a.animalName, a.animalId);
          return {
            id: a.adoptionId,
            detailType: 'adoption',
            cells: [
              { html: `<strong class="font-monospace text-success">${a.adoptionId}</strong><div class="small text-muted" style="font-size:0.7rem;">${a.applicationDate}</div>`, csv: a.adoptionId },
              { html: `<strong>${a.donorName}</strong><div class="small text-muted" style="font-size:0.7rem;">${a.donorType || 'Individual'} &bull; ${getContributionSource(a) === 'Citizen' ? 'Online' : 'Assisted'}</div>`, csv: a.donorName },
              { html: `<strong>${a.animalName.split('(')[0].trim()}</strong><div class="small text-muted fst-italic" style="font-size:0.7rem;">${sp} &bull; ${a.durationLabel}</div>`, csv: `${a.animalName} - ${a.durationLabel}` },
              { html: `<strong class="${paid ? 'text-success' : 'text-muted'}">${formatINR(a.amount)}</strong>`, csv: a.amount || 0 },
              { html: `<span class="badge ${paid ? 'bg-success-subtle text-success border' : 'bg-warning-subtle text-warning-emphasis border'}">${a.paymentStatus || 'Paid'}</span>`, csv: a.paymentStatus || 'Paid' },
              { html: certGen ? `<span class="badge bg-success">Generated</span><div class="font-monospace small text-muted" style="font-size:0.68rem;">${a.certificateNo}</div>` : `<span class="badge bg-secondary-subtle text-secondary border">Not Generated</span>`, csv: certGen ? `Generated (${a.certificateNo})` : 'Not Generated' }
            ],
            csvExtra: {
              'Contribution Date': a.applicationDate,
              'Contribution Type': a.donorType || 'Individual Citizen',
              'Contribution Source': getContributionSource(a),
              'Message Status': a.messageStatus || 'Pending Approval'
            },
            raw: a
          };
        })
      };
    },

    // =========================================================================
    // 4. SPECIAL REQUEST REPORT
    // =========================================================================
    _buildSpecialRequestReport: function (f) {
      const all = window.WildlifeData ? WildlifeData.getSpecialRequests() : [];
      const rows = all.filter(r => {
        if (!inDateRange(r.requestDate, f.fromDate, f.toDate)) return false;
        if (f.requestType && f.requestType !== 'all' && r.requestType !== f.requestType) return false;
        if (f.targetAnimal && f.targetAnimal !== 'all' && inferTargetAnimalName(r) !== f.targetAnimal) return false;
        if (f.paymentStatus && f.paymentStatus !== 'all' && String(r.paymentStatus || 'Paid') !== f.paymentStatus) return false;
        if (f.requestStatus && f.requestStatus !== 'all' && String(r.status || '') !== f.requestStatus) return false;
        if (f.contributionSource && f.contributionSource !== 'all' && getContributionSource(r) !== f.contributionSource) return false;
        if (f.messageStatus && f.messageStatus !== 'all' && String(r.messageStatus || 'Pending Approval') !== f.messageStatus) return false;
        return true;
      });

      let totalConfirmedAmt = 0;
      let paidCount = 0;
      let unpaidCount = 0;
      let pendingMsgs = 0;
      let approvedMsgs = 0;
      let rejectedMsgs = 0;

      rows.forEach(r => {
        const paid = isPaidStatus(r);
        if (paid) {
          totalConfirmedAmt += (Number(r.donationAmount) || 0);
          paidCount++;
        } else {
          unpaidCount++;
        }
        const ms = r.messageStatus || 'Pending Approval';
        if (ms === 'Approved') approvedMsgs++;
        else if (ms === 'Rejected') rejectedMsgs++;
        else pendingMsgs++;
      });

      return {
        reportId: 'special_request',
        totalInScope: all.length,
        matchedCount: rows.length,
        kpis: [
          { label: 'Total Special Requests', value: rows.length, sub: `Paid: ${paidCount} | Unpaid/Failed: ${unpaidCount}`, accent: 'text-dark' },
          { label: 'Confirmed Contributions', value: formatINR(totalConfirmedAmt), sub: 'Paid / Confirmed only', accent: 'text-success' },
          { label: 'Pending Message Reviews', value: pendingMsgs, sub: 'Awaiting Zoo Admin review', accent: 'text-warning-emphasis' },
          { label: 'Approved Public Messages', value: approvedMsgs, sub: `Rejected Messages: ${rejectedMsgs}`, accent: 'text-primary' }
        ],
        columns: ['Special Request Ref', 'Contributor Name', 'Request Type', 'Target Animal / Activity', 'Contribution Amount', 'Current Status'],
        rows: rows.map(r => {
          const paid = isPaidStatus(r);
          const targetAnimal = inferTargetAnimalName(r);
          return {
            id: r.requestId,
            detailType: 'request',
            cells: [
              { html: `<strong class="font-monospace text-dark">${r.requestId}</strong><div class="small text-muted" style="font-size:0.7rem;">${r.requestDate}</div>`, csv: r.requestId },
              { html: `<strong>${r.applicantName}</strong><div class="small text-muted" style="font-size:0.7rem;">${getContributionSource(r) === 'Citizen' ? 'Citizen Portal' : 'Assisted / Office / CSR'}</div>`, csv: r.applicantName },
              { html: `<span class="badge bg-info-subtle text-dark border">${r.requestTypeLabel || r.requestType}</span>`, csv: r.requestTypeLabel || r.requestType },
              { html: `<div class="fw-semibold">${r.animalTarget || r.proposedName || '—'}</div><div class="small text-muted" style="font-size:0.7rem;">${targetAnimal}</div>`, csv: r.animalTarget || r.proposedName || '' },
              { html: `<strong class="${paid ? 'text-success' : 'text-muted'}">${formatINR(r.donationAmount)}</strong>`, csv: r.donationAmount || 0 },
              { html: `<span class="badge ${paid ? 'bg-success' : 'bg-danger'}">${paid ? 'Confirmed / Paid' : (r.paymentStatus || r.status || 'Pending')}</span><div class="small text-muted" style="font-size:0.68rem;">Msg: ${r.messageStatus || 'Pending Approval'}</div>`, csv: paid ? 'Confirmed / Paid' : (r.paymentStatus || r.status || 'Pending') }
            ],
            csvExtra: {
              'Request Date': r.requestDate,
              'Payment Status': r.paymentStatus || 'Paid',
              'Certificate No': (paid && r.certificateNo) ? r.certificateNo : 'Not Generated',
              'Message Status': r.messageStatus || 'Pending Approval'
            },
            raw: r
          };
        })
      };
    },

    // =========================================================================
    // 5. DONOR MESSAGE & SPONSOR WALL REPORT
    // =========================================================================
    _buildSponsorWallReport: function (f) {
      const adoptions = window.WildlifeData ? WildlifeData.getAdoptions() : [];
      const requests = window.WildlifeData ? WildlifeData.getSpecialRequests() : [];

      const unified = [
        ...adoptions.map(a => {
          const paid = isPaidStatus(a);
          const msgStatus = a.messageStatus || 'Pending Approval';
          const published = paid && (a.wallConsent !== false) && msgStatus === 'Approved';
          return {
            refId: a.adoptionId,
            donorName: a.donorName,
            contributionType: 'Animal Adoption',
            animalName: a.animalName ? a.animalName.split('(')[0].trim() : 'Wildlife',
            animalId: a.animalId,
            targetLabel: a.animalName ? a.animalName.split('(')[0].trim() : a.adoptionId,
            messageText: a.donorMessage || '',
            messageStatus: msgStatus,
            published: published,
            publicationStatus: published ? 'Published' : 'Not Published',
            date: a.applicationDate,
            paymentStatus: a.paymentStatus || 'Paid',
            detailType: 'adoption',
            raw: a
          };
        }),
        ...requests.map(r => {
          const paid = isPaidStatus(r);
          const msgStatus = r.messageStatus || 'Pending Approval';
          const published = paid && (r.wallConsent !== false) && msgStatus === 'Approved';
          const inferredAnimal = inferTargetAnimalName(r);
          return {
            refId: r.requestId,
            donorName: r.applicantName,
            contributionType: 'Special Request',
            animalName: inferredAnimal,
            animalId: r.targetAnimalId || null,
            targetLabel: `${r.requestId} • ${r.animalTarget || r.requestTypeLabel}`,
            messageText: r.donorMessage || '',
            messageStatus: msgStatus,
            published: published,
            publicationStatus: published ? 'Published' : 'Not Published',
            date: r.requestDate,
            paymentStatus: r.paymentStatus || 'Paid',
            detailType: 'request',
            raw: r
          };
        })
      ].filter(item => Boolean(item.messageText && item.messageText.trim()));

      const rows = unified.filter(m => {
        if (!inDateRange(m.date, f.fromDate, f.toDate)) return false;
        if (f.contributionType && f.contributionType !== 'all' && m.contributionType !== f.contributionType) return false;
        if (f.animalName && f.animalName !== 'all' && m.animalName !== f.animalName) return false;
        if (f.messageStatus && f.messageStatus !== 'all' && m.messageStatus !== f.messageStatus) return false;
        if (f.publicationStatus && f.publicationStatus !== 'all' && m.publicationStatus !== f.publicationStatus) return false;
        return true;
      });

      const pendingCount = rows.filter(m => m.messageStatus === 'Pending Approval').length;
      const approvedCount = rows.filter(m => m.messageStatus === 'Approved').length;
      const rejectedCount = rows.filter(m => m.messageStatus === 'Rejected').length;
      const publishedCount = rows.filter(m => m.published).length;

      return {
        reportId: 'sponsor_wall',
        totalInScope: unified.length,
        matchedCount: rows.length,
        kpis: [
          { label: 'Total Messages Submitted', value: rows.length, sub: 'Adoption & Special Request', accent: 'text-dark' },
          { label: 'Pending Review', value: pendingCount, sub: 'Not publicly shown', accent: 'text-warning-emphasis' },
          { label: 'Approved Messages', value: approvedCount, sub: 'Verified by Zoo Admin', accent: 'text-success' },
          { label: 'Rejected Messages', value: rejectedCount, sub: 'Hidden from Sponsor Wall', accent: 'text-danger' },
          { label: 'Published on Wall', value: publishedCount, sub: 'Paid + Consented + Approved', accent: 'text-primary' }
        ],
        columns: ['Donor / Contributor Name', 'Contribution Type', 'Animal / Request Ref', 'Message Status', 'Publication Status', 'Submission Date'],
        rows: rows.map(m => {
          const msgCls = m.messageStatus === 'Approved' ? 'bg-success' : (m.messageStatus === 'Pending Approval' ? 'bg-warning text-dark' : 'bg-danger');
          return {
            id: m.refId,
            detailType: m.detailType,
            cells: [
              { html: `<strong>${m.donorName}</strong>`, csv: m.donorName },
              { html: `<span class="badge ${m.contributionType === 'Animal Adoption' ? 'bg-success-subtle text-success' : 'bg-warning-subtle text-dark'} border">${m.contributionType}</span>`, csv: m.contributionType },
              { html: `<div class="fw-semibold">${m.targetLabel}</div><div class="small text-muted font-monospace" style="font-size:0.7rem;">${m.refId}</div>`, csv: `${m.refId} (${m.targetLabel})` },
              { html: `<span class="badge ${msgCls}">${m.messageStatus}</span>`, csv: m.messageStatus },
              { html: `<span class="badge ${m.published ? 'bg-primary-subtle text-primary border' : 'bg-secondary-subtle text-secondary border'}">${m.publicationStatus}</span>`, csv: m.publicationStatus },
              { html: `${m.date}`, csv: m.date }
            ],
            csvExtra: {
              'Payment Status': m.paymentStatus,
              'Public Display Note': m.published ? m.messageText : 'Hidden / Generic Thank-You Displayed'
            },
            raw: m.raw
          };
        })
      };
    },

    // =========================================================================
    // 6. DAILY EXPENSE REPORT
    // =========================================================================
    _buildDailyExpenseReport: function (f) {
      const all = window.WildlifeData ? WildlifeData.getExpenses() : [];
      const rows = all.filter(e => {
        if (!inDateRange(e.expenseDate, f.fromDate, f.toDate)) return false;
        if (f.expenseCategory && f.expenseCategory !== 'all' && e.category !== f.expenseCategory) return false;
        const srcLabel = e.donorFundSource || 'Unallocated / Source Not Recorded';
        if (f.fundSource && f.fundSource !== 'all' && srcLabel !== f.fundSource) return false;
        return true;
      });

      let totalAmt = 0;
      const categoryTotals = {};
      rows.forEach(e => {
        const amt = Number(e.amount) || 0;
        totalAmt += amt;
        const cat = e.category || 'Uncategorised';
        if (!categoryTotals[cat]) categoryTotals[cat] = { count: 0, amount: 0 };
        categoryTotals[cat].count++;
        categoryTotals[cat].amount += amt;
      });

      const categoryBreakdown = Object.keys(categoryTotals).map(cat => ({
        category: cat,
        count: categoryTotals[cat].count,
        amount: categoryTotals[cat].amount,
        share: totalAmt > 0 ? ((categoryTotals[cat].amount / totalAmt) * 100).toFixed(1) + '%' : '0.0%'
      }));

      return {
        reportId: 'daily_expense',
        totalInScope: all.length,
        matchedCount: rows.length,
        kpis: [
          { label: 'Total Expense Records', value: rows.length, sub: 'Recorded utilisation vouchers', accent: 'text-dark' },
          { label: 'Total Expense Amount', value: formatINR(totalAmt), sub: 'Sum of filtered vouchers', accent: 'text-danger' },
          { label: 'Expense Categories', value: categoryBreakdown.length, sub: 'Active categories in view', accent: 'text-primary' }
        ],
        categoryBreakdown: categoryBreakdown,
        columns: ['Expense Date', 'Expense Category', 'Description', 'Amount', 'Fund Source', 'Voucher / Ref No.'],
        rows: rows.map(e => {
          const fundLabel = e.donorFundSource || 'Unallocated / Source Not Recorded';
          return {
            id: e.voucherRef || e.expenseId,
            detailType: 'expense',
            cells: [
              { html: `${e.expenseDate}`, csv: e.expenseDate },
              { html: `<span class="badge bg-primary-subtle text-primary border">${e.category}</span>`, csv: e.category },
              { html: `<div class="small" style="max-width:300px;">${e.description}</div>`, csv: e.description },
              { html: `<strong class="text-danger">${formatINR(e.amount)}</strong>`, csv: e.amount || 0 },
              { html: `<span class="badge bg-light text-dark border">${fundLabel}</span>`, csv: fundLabel },
              { html: `<code class="text-dark">${e.voucherRef || e.expenseId}</code><div class="small text-muted" style="font-size:0.68rem;">${e.recordedBy || ''}</div>`, csv: e.voucherRef || e.expenseId }
            ],
            csvExtra: {
              'Recorded By': e.recordedBy || ''
            },
            raw: e
          };
        })
      };
    },

    // =========================================================================
    // 7. FUND COLLECTION & UTILISATION REPORT
    // =========================================================================
    _buildFundUtilisationReport: function (f, roleId) {
      const tickets = window.WildlifeData ? WildlifeData.getTickets() : [];
      const adoptions = window.WildlifeData ? WildlifeData.getAdoptions() : [];
      const requests = window.WildlifeData ? WildlifeData.getSpecialRequests() : [];
      const expenses = window.WildlifeData ? WildlifeData.getExpenses() : [];

      const ledger = [];

      // 1. Confirmed Paid Tickets -> Ticket Collection
      tickets.forEach(t => {
        if (!isTicketPaid(t)) return;
        ledger.push({
          refNo: t.ticketNo,
          date: t.bookingDate,
          txnType: 'Ticket Collection',
          collectionType: 'Ticket Collection',
          fundSourceBucket: 'ticket',
          fundSourceLabel: 'Ticket Collection',
          expenseCategory: '',
          description: `Zoo entry ticket (${getTicketVisitorCount(t)} visitors) — ${t.visitorName}`,
          collectionAmount: Number(t.totalAmount) || 0,
          expenseAmount: 0,
          detailType: 'ticket',
          raw: t
        });
      });

      // 2. Confirmed Paid Adoptions -> Donor Fund Source
      adoptions.forEach(a => {
        if (!isPaidStatus(a)) return;
        ledger.push({
          refNo: a.adoptionId,
          date: a.applicationDate,
          txnType: 'Adoption & Donation',
          collectionType: 'Adoption & Donation',
          fundSourceBucket: 'donor',
          fundSourceLabel: 'Donor Fund Source',
          expenseCategory: '',
          description: `${a.animalName.split('(')[0].trim()} (${a.durationLabel}) — ${a.donorName}`,
          collectionAmount: Number(a.amount) || 0,
          expenseAmount: 0,
          detailType: 'adoption',
          raw: a
        });
      });

      // 3. Confirmed Paid Special Requests -> Donor Fund Source
      requests.forEach(r => {
        if (!isPaidStatus(r)) return;
        ledger.push({
          refNo: r.requestId,
          date: r.requestDate,
          txnType: 'Special Request',
          collectionType: 'Special Request',
          fundSourceBucket: 'donor',
          fundSourceLabel: 'Donor Fund Source',
          expenseCategory: '',
          description: `${r.requestTypeLabel || r.requestType} — ${r.applicantName}`,
          collectionAmount: Number(r.donationAmount) || 0,
          expenseAmount: 0,
          detailType: 'request',
          raw: r
        });
      });

      // 4. Recorded Daily Expenses -> Attributed only where fund source recorded; else Unallocated
      expenses.forEach(e => {
        const cls = classifyExpenseFundSource(e);
        ledger.push({
          refNo: e.voucherRef || e.expenseId,
          date: e.expenseDate,
          txnType: 'Daily Expense',
          collectionType: 'Expense Utilisation',
          fundSourceBucket: cls.bucket,
          fundSourceLabel: cls.label,
          recordedFundSubLabel: e.donorFundSource || 'Unallocated / Source Not Recorded',
          expenseCategory: e.category || '',
          description: `${e.category}: ${e.description}`,
          collectionAmount: 0,
          expenseAmount: Number(e.amount) || 0,
          detailType: 'expense',
          raw: e
        });
      });

      // Sort descending by date
      ledger.sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));

      const filtered = ledger.filter(item => {
        if (!inDateRange(item.date, f.fromDate, f.toDate)) return false;
        const dStr = String(item.date || '');
        if (f.year && f.year !== 'all' && dStr.slice(0, 4) !== f.year) return false;
        if (f.month && f.month !== 'all' && dStr.slice(5, 7) !== f.month) return false;
        if (f.fundSource && f.fundSource !== 'all' && item.fundSourceLabel !== f.fundSource) return false;
        if (f.collectionType && f.collectionType !== 'all' && item.collectionType !== f.collectionType) return false;
        if (f.expenseCategory && f.expenseCategory !== 'all') {
          if (item.expenseAmount <= 0 || item.expenseCategory !== f.expenseCategory) return false;
        }
        return true;
      });

      let donorCollection = 0;
      let ticketCollection = 0;
      let totalExpenses = 0;
      let donorAllocatedExpenses = 0;
      let ticketAllocatedExpenses = 0;
      let unallocatedExpenses = 0;

      const monthMap = {};

      filtered.forEach(item => {
        const ym = String(item.date || 'Unknown').slice(0, 7);
        if (!monthMap[ym]) {
          monthMap[ym] = {
            monthKey: ym,
            donorCollection: 0,
            ticketCollection: 0,
            totalCollection: 0,
            allocatedExpenses: 0,
            unallocatedExpenses: 0,
            totalExpenses: 0
          };
        }

        if (item.collectionAmount > 0) {
          if (item.fundSourceBucket === 'donor') {
            donorCollection += item.collectionAmount;
            monthMap[ym].donorCollection += item.collectionAmount;
          } else if (item.fundSourceBucket === 'ticket') {
            ticketCollection += item.collectionAmount;
            monthMap[ym].ticketCollection += item.collectionAmount;
          }
          monthMap[ym].totalCollection += item.collectionAmount;
        }

        if (item.expenseAmount > 0) {
          totalExpenses += item.expenseAmount;
          monthMap[ym].totalExpenses += item.expenseAmount;
          if (item.fundSourceBucket === 'donor') {
            donorAllocatedExpenses += item.expenseAmount;
            monthMap[ym].allocatedExpenses += item.expenseAmount;
          } else if (item.fundSourceBucket === 'ticket') {
            ticketAllocatedExpenses += item.expenseAmount;
            monthMap[ym].allocatedExpenses += item.expenseAmount;
          } else {
            unallocatedExpenses += item.expenseAmount;
            monthMap[ym].unallocatedExpenses += item.expenseAmount;
          }
        }
      });

      const totalCollection = donorCollection + ticketCollection;
      const canCalcBalance = filtered.length > 0 && (!f.expenseCategory || f.expenseCategory === 'all') && (!f.collectionType || f.collectionType === 'all');
      const netRemainingBalance = totalCollection - totalExpenses;

      const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      const monthlySummary = Object.values(monthMap)
        .sort((a, b) => b.monthKey.localeCompare(a.monthKey))
        .map(m => {
          const parts = m.monthKey.split('-');
          const label = parts.length === 2
            ? `${monthNames[parseInt(parts[1], 10) - 1] || parts[1]} ${parts[0]}`
            : m.monthKey;
          return Object.assign({}, m, {
            monthLabel: label,
            remainingBalance: m.totalCollection - m.totalExpenses
          });
        });

      return {
        reportId: 'fund_utilisation',
        totalInScope: ledger.length,
        matchedCount: filtered.length,
        financialMeta: {
          donorCollection,
          ticketCollection,
          totalCollection,
          totalExpenses,
          donorAllocatedExpenses,
          ticketAllocatedExpenses,
          unallocatedExpenses,
          canCalcBalance,
          netRemainingBalance,
          isDeptAdmin: roleId === 'dept-admin'
        },
        monthlySummary: monthlySummary,
        kpis: [
          { label: 'Donor Fund Source Collection', value: formatINR(donorCollection), sub: 'Adoptions + Special Requests', accent: 'text-success' },
          { label: 'Ticket Collection', value: formatINR(ticketCollection), sub: 'Confirmed paid gate passes', accent: 'text-primary' },
          { label: 'Total Fund Collection', value: formatINR(totalCollection), sub: 'Combined valid collections', accent: 'text-dark' },
          { label: 'Total Fund Used / Expenses', value: formatINR(totalExpenses), sub: unallocatedExpenses > 0 ? `Includes ${formatINR(unallocatedExpenses)} unallocated` : 'All vouchers source-tagged', accent: 'text-danger' },
          { label: 'Remaining Balance', value: canCalcBalance ? formatINR(netRemainingBalance) : 'N/A (Filtered View)', sub: unallocatedExpenses > 0 ? 'Overall net only (unallocated present)' : 'Confirmed inflows minus expenses', accent: canCalcBalance ? 'text-success' : 'text-muted' }
        ],
        columns: ['Transaction / Expense Ref', 'Date', 'Transaction Type', 'Fund Source', 'Description', 'Collection (₹)', 'Expense (₹)'],
        rows: filtered.map(item => ({
          id: item.refNo,
          detailType: item.detailType,
          cells: [
            { html: `<code class="fw-bold text-dark">${item.refNo}</code>`, csv: item.refNo },
            { html: `${item.date}`, csv: item.date },
            { html: `<span class="badge ${item.expenseAmount > 0 ? 'bg-danger-subtle text-danger' : (item.fundSourceBucket === 'ticket' ? 'bg-primary-subtle text-primary' : 'bg-success-subtle text-success')} border">${item.txnType}</span>`, csv: item.txnType },
            { html: `<span class="badge bg-light text-dark border">${item.fundSourceLabel}</span>${item.recordedFundSubLabel && item.recordedFundSubLabel !== item.fundSourceLabel ? `<div class="small text-muted" style="font-size:0.68rem;">${item.recordedFundSubLabel}</div>` : ''}`, csv: item.fundSourceLabel },
            { html: `<div class="small" style="max-width:260px;">${item.description}</div>`, csv: item.description },
            { html: item.collectionAmount > 0 ? `<strong class="text-success">+${formatINR(item.collectionAmount)}</strong>` : '<span class="text-muted">—</span>', csv: item.collectionAmount > 0 ? item.collectionAmount : 0 },
            { html: item.expenseAmount > 0 ? `<strong class="text-danger">-${formatINR(item.expenseAmount)}</strong>` : '<span class="text-muted">—</span>', csv: item.expenseAmount > 0 ? item.expenseAmount : 0 }
          ],
          csvExtra: {},
          raw: item.raw
        }))
      };
    },

    /**
     * Generate RFC 4180 CSV from currently filtered report output
     */
    generateCsv: function (reportResult, reportDef, roleMeta, filterSummaryText) {
      const lines = [];
      const genDate = new Date().toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' });

      lines.push(['Government of Sikkim — Forest and Environment Department'].map(escapeCsvCell).join(','));
      lines.push(['My Child from Wild — Himalayan Zoological Park, Gangtok'].map(escapeCsvCell).join(','));
      lines.push(['Report Title', reportDef.title].map(escapeCsvCell).join(','));
      lines.push(['Active Role', `${roleMeta.label} (${roleMeta.officerName})`].map(escapeCsvCell).join(','));
      lines.push(['Generated On', genDate].map(escapeCsvCell).join(','));
      lines.push(['Applied Filters', filterSummaryText || 'None (All records in scope)'].map(escapeCsvCell).join(','));
      lines.push(['Matching Records', reportResult.matchedCount].map(escapeCsvCell).join(','));
      lines.push('');

      // Determine extra CSV headers from first row if present
      const extraKeys = (reportResult.rows.length && reportResult.rows[0].csvExtra)
        ? Object.keys(reportResult.rows[0].csvExtra)
        : [];
      const headers = [...reportResult.columns, ...extraKeys];
      lines.push(headers.map(escapeCsvCell).join(','));

      reportResult.rows.forEach(row => {
        const baseVals = row.cells.map(c => c.csv);
        const extraVals = extraKeys.map(k => (row.csvExtra ? row.csvExtra[k] : ''));
        lines.push([...baseVals, ...extraVals].map(escapeCsvCell).join(','));
      });

      return '\uFEFF' + lines.join('\r\n');
    }
  };

  window.WildlifeReportsEngine = WildlifeReportsEngine;
})(window);
