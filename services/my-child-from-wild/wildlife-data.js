/**
 * wildlife-data.js
 * State management, workflow engine and audit logging for 'My Child from Wild' Service.
 * Forest and Environment Department, Government of Sikkim.
 */

(function () {
  'use strict';

  const STORAGE_KEY_TICKETS = 'hzp_tickets_v1';
  const STORAGE_KEY_ADOPTIONS = 'hzp_adoptions_v1';
  const STORAGE_KEY_REQUESTS = 'hzp_special_requests_v1';
  const STORAGE_KEY_EXPENSES = 'hzp_daily_expenses_v1';
  const STORAGE_KEY_CMS = 'hzp_cms_content_v1';
  const STORAGE_KEY_ROLE = 'hzp_active_role_v1';
  const STORAGE_KEY_TICKET_RATES = 'hzp_ticket_rates_v1';
  const STORAGE_KEY_PARKING_RATES = 'hzp_parking_rates_v1';
  const STORAGE_KEY_ADOPTION_MASTERS = 'hzp_adoption_masters_v1';
  const STORAGE_KEY_SPECIAL_REQ_MASTERS = 'hzp_special_req_masters_v1';
  const STORAGE_KEY_NOTIFICATIONS = 'hzp_notifications_v1';
  const STORAGE_KEY_CERTIFICATES = 'hzp_certificates_v1';
  const STORAGE_KEY_STAGE05_MIGRATED = 'hzp_stage05_cert_sync_v2';

  // Active Demo Citizen Identity (matches service-config.json)
  const ACTIVE_CITIZEN_ID = 'CIT-SONAM-001';
  const ACTIVE_CITIZEN_NAME = 'Sonam Lepcha';
  const ACTIVE_CITIZEN_EMAIL = 'sonam.lepcha@gmail.com';

  // Centralized Configurable Certificate Generation Settings (Stage 05)
  const CERTIFICATE_CONFIG = {
    prefix: 'MCFW',
    adoptionCode: 'ADO',
    specialRequestCode: 'SR',
    sequenceDigits: 4,
    titles: {
      adoption: 'CERTIFICATE OF ADOPTION',
      special_request: 'CERTIFICATE OF SPECIAL REQUEST CONTRIBUTION'
    },
    programme: {
      name: 'My Child from Wild',
      government: 'Government of Sikkim',
      department: 'Forest and Environment Department',
      zoo: 'Himalayan Zoological Park',
      location: 'Himalayan Zoological Park, Gangtok, Sikkim'
    },
    signatoryPlaceholder: {
      label: 'Authorised Signatory',
      office: 'Himalayan Zoological Park, Gangtok, Sikkim',
      department: 'Forest and Environment Department, Government of Sikkim',
      pendingNote: 'Signatory Name, Designation & Official Seal — Pending Departmental Confirmation'
    }
  };

  const ANIMAL_IDENTIFICATION_MAP = {
    'red-panda': { animalIdNo: 'HZP-RP-01', commonName: 'Red Panda', species: 'Ailurus fulgens', badge: 'State Animal of Sikkim', image: 'assets/images/red-panda-tree.jpg' },
    'snow-leopard': { animalIdNo: 'HZP-SL-02', commonName: 'Snow Leopard', species: 'Panthera uncia', badge: 'Ghost of the Mountains', image: 'assets/images/snow-leopard.jpg' },
    'black-bear': { animalIdNo: 'HZP-HB-03', commonName: 'Himalayan Black Bear', species: 'Ursus thibetanus', badge: 'High-Altitude Marvel', image: 'assets/images/himalayan-bear.jpg' },
    'tibetan-wolf': { animalIdNo: 'HZP-TW-04', commonName: 'Tibetan Wolf', species: 'Canis lupus chanco', badge: 'Endangered Predator', image: 'assets/images/tibetan-wolf.jpg' },
    'blue-sheep': { animalIdNo: 'HZP-BS-05', commonName: 'Bharal / Blue Sheep', species: 'Pseudois nayaur', badge: 'Cliff Dweller', image: 'assets/images/blue-sheep.jpg' },
    'blood-pheasant': { animalIdNo: 'HZP-BP-06', commonName: 'Blood Pheasant', species: 'Ithaginis cruentus', badge: 'State Bird of Sikkim', image: 'assets/images/blood-pheasant.jpg' }
  };

  // Configurable Initial Masters
  const INITIAL_TICKET_RATES = {
    domestic: { adult: 50, child: 25, student: 20, under5: 0 },
    foreign: { adult: 100, child: 50, student: 50, under5: 0 }
  };

  const INITIAL_PARKING_RATES = [
    { typeId: "two_wheeler", label: "Two Wheeler / Motorcycle / Scooter", rate: 20, status: "Active" },
    { typeId: "small_lmv", label: "Light Motor Vehicle / Car / SUV", rate: 40, status: "Active" },
    { typeId: "heavy_bus", label: "Mini Bus / Tourist Coach", rate: 100, status: "Active" }
  ];

  const INITIAL_ADOPTION_MASTERS = {
    minCustomAmount: 10,
    animals: [
      {
        id: "red-panda",
        name: "Red Panda (Ailurus fulgens)",
        badge: "State Animal of Sikkim",
        status: "Active",
        durations: [
          { durationId: "weekly", label: "Weekly Support (7 Days)", amount: 1500, benefits: "E-Certificate, Name in Weekly Supporter Register, 1 Free Entry Pass" },
          { durationId: "monthly", label: "Monthly Adoption (30 Days)", amount: 5000, benefits: "Framed Citation, Digital Badge, Enclosure Board Mention, 2 Entry Passes" },
          { durationId: "quarterly", label: "Quarterly Foster (90 Days)", amount: 14000, benefits: "Personalized Enclosure Signboard, Vet Health Report, 5 Entry Passes" },
          { durationId: "half_yearly", label: "Half-Yearly Guardian (180 Days)", amount: 25000, benefits: "Silver Guardian Plaque on Moat, Bi-monthly Vet Updates, 10 Entry Passes" },
          { durationId: "annually", label: "Annual Patron (365 Days)", amount: 45000, benefits: "Gold Patron Citation, Permanent Honours Board, VIP Guided Tour, 80G Receipt" }
        ]
      },
      {
        id: "snow-leopard",
        name: "Snow Leopard (Panthera uncia)",
        badge: "Ghost of the Mountains",
        status: "Active",
        durations: [
          { durationId: "weekly", label: "Weekly Support (7 Days)", amount: 2500, benefits: "E-Certificate, Name in High-Altitude Predator Register, 1 Free Pass" },
          { durationId: "monthly", label: "Monthly Adoption (30 Days)", amount: 8000, benefits: "Framed Snow Leopard Citation, Digital Badge, Enclosure Mention, 2 Free Passes" },
          { durationId: "quarterly", label: "Quarterly Foster (90 Days)", amount: 22000, benefits: "High-Moat Personal Signboard, Quarterly Vet Video Update, 5 Free Passes" },
          { durationId: "half_yearly", label: "Half-Yearly Guardian (180 Days)", amount: 40000, benefits: "Silver Guardian Plaque, Bi-monthly Vet Updates, 10 Entry Passes" },
          { durationId: "annually", label: "Annual Patron (365 Days)", amount: 75000, benefits: "Gold Carnivore Citation, VIP Guided Sanctuary Tour, Permanent Honours Board" }
        ]
      },
      {
        id: "black-bear",
        name: "Himalayan Black Bear (Ursus thibetanus)",
        badge: "High-Altitude Marvel",
        status: "Active",
        durations: [
          { durationId: "weekly", label: "Weekly Support (7 Days)", amount: 2000, benefits: "E-Certificate, Name in Bear Sanctuary Register, 1 Free Entry Pass" },
          { durationId: "monthly", label: "Monthly Adoption (30 Days)", amount: 6500, benefits: "Framed Citation, Digital Badge, Enclosure Display Mention, 2 Free Passes" },
          { durationId: "quarterly", label: "Quarterly Foster (90 Days)", amount: 18000, benefits: "Personalized Enclosure Signboard, Vet Health Report, 5 Free Passes" },
          { durationId: "annually", label: "Annual Patron (365 Days)", amount: 60000, benefits: "Gold Bear Patron Citation, Permanent Honours Board, 80G Tax Exemption" }
        ]
      },
      {
        id: "tibetan-wolf",
        name: "Tibetan Wolf (Canis lupus chanco)",
        badge: "Endangered Predator",
        status: "Active",
        durations: [
          { durationId: "weekly", label: "Weekly Support (7 Days)", amount: 1800, benefits: "E-Certificate, Name in Wolf Conservation Register, 1 Free Entry Pass" },
          { durationId: "monthly", label: "Monthly Adoption (30 Days)", amount: 5500, benefits: "Framed Citation, Digital Badge, Enclosure Display Mention, 2 Free Passes" },
          { durationId: "quarterly", label: "Quarterly Foster (90 Days)", amount: 15000, benefits: "Wolf Habitat Personal Signboard, Vet Health Report, 5 Free Passes" },
          { durationId: "annually", label: "Annual Patron (365 Days)", amount: 50000, benefits: "Gold Patron Citation, Permanent Honours Board, VIP Guided Tour" }
        ]
      },
      {
        id: "blue-sheep",
        name: "Bharal / Blue Sheep (Pseudois nayaur)",
        badge: "Cliff Dweller",
        status: "Active",
        durations: [
          { durationId: "weekly", label: "Weekly Support (7 Days)", amount: 1000, benefits: "E-Certificate, Name in Herbivore Register, 1 Free Entry Pass" },
          { durationId: "monthly", label: "Monthly Adoption (30 Days)", amount: 3500, benefits: "Framed Citation, Enclosure Display Board Mention, 2 Entry Passes" },
          { durationId: "quarterly", label: "Quarterly Foster (90 Days)", amount: 9500, benefits: "Personalized Enclosure Signboard, Vet Report, 4 Entry Passes" },
          { durationId: "annually", label: "Annual Patron (365 Days)", amount: 30000, benefits: "Gold Patron Citation, Permanent Honours Board, 80G Certificate" }
        ]
      },
      {
        id: "blood-pheasant",
        name: "Blood Pheasant (Ithaginis cruentus)",
        badge: "State Bird of Sikkim",
        status: "Active",
        durations: [
          { durationId: "weekly", label: "Weekly Support (7 Days)", amount: 800, benefits: "E-Certificate, Name in State Bird Supporter Register, 1 Free Entry Pass" },
          { durationId: "monthly", label: "Monthly Adoption (30 Days)", amount: 2500, benefits: "Framed Citation, Aviary Display Board Mention, 2 Free Passes" },
          { durationId: "quarterly", label: "Quarterly Foster (90 Days)", amount: 7000, benefits: "Personalized Aviary Signboard, Vet Report, 4 Free Passes" },
          { durationId: "annually", label: "Annual Patron (365 Days)", amount: 22000, benefits: "Gold State Bird Citation, Permanent Honours Board, 80G Tax Exemption" }
        ]
      }
    ]
  };

  const INITIAL_SPECIAL_REQ_MASTERS = [
    {
      id: "name_baby",
      label: "Target Baby Animal (Ceremonial Naming)",
      status: "Active",
      targets: [
        { targetId: "tgt_snow_cub", name: "Snow Leopard Cub (Born Oct 2026)", minDonation: 10000 },
        { targetId: "tgt_panda_baby", name: "Red Panda Baby (Born Nov 2026)", minDonation: 12000 }
      ]
    },
    {
      id: "foster_safari",
      label: "Custom Foster & Eco-Club Safari",
      status: "Active",
      targets: [
        { targetId: "tgt_safari_eco", name: "Guided Eco-Club Educational Tour (Up to 50 Students)", minDonation: 7500 },
        { targetId: "tgt_safari_research", name: "Specialised Botanical & Fauna Research Excursion", minDonation: 12500 }
      ]
    },
    {
      id: "csr_enrichment",
      label: "Corporate CSR Enclosure Enrichment",
      status: "Active",
      targets: [
        { targetId: "tgt_enrich_panda", name: "Winter Thermal Lamp & Climbing Log (Red Panda Habitat No. 2)", minDonation: 25000 },
        { targetId: "tgt_enrich_bear", name: "Water Pool Moat & Wooden Perches (Black Bear Enclosure)", minDonation: 35000 }
      ]
    },
    {
      id: "memorial_bench",
      label: "Memorial Tree / Enclosure Bench",
      status: "Active",
      targets: [
        { targetId: "tgt_bench_viewpoint", name: "Eco Memorial Teak Wood Bench (Bulbuley Viewpoint)", minDonation: 15000 },
        { targetId: "tgt_tree_plantation", name: "Indigenous Conifer Tree Plantation Cluster (5 Saplings)", minDonation: 18000 }
      ]
    }
  ];

  // Initial Seed Data with Complete Audit History
  const INITIAL_TICKETS = [
    {
      ticketNo: 'TK-2026-8091',
      bookingDate: '2026-11-26',
      visitDate: '2026-11-27',
      visitorName: 'Tenzing Norbu',
      phone: '+91 98320 11223',
      email: 'tenzing.norbu@gmail.com',
      adults: 2,
      children: 1,
      students: 0,
      totalAmount: 125,
      channel: 'Online Portal',
      paymentMode: 'Sikkim e-Payment / UPI',
      paymentStatus: 'Paid',
      txnId: 'TXN-HZP-98231',
      status: 'Verified',
      verifiedAt: '2026-11-27 10:15 AM',
      verifiedBy: 'OP-HZP-004 (Gate 1)',
      history: [
        {
          timestamp: '2026-11-26 14:10',
          actor: 'Tenzing Norbu',
          role: 'Citizen / Visitor',
          action: 'Online Booking & Payment Confirmed',
          remarks: 'Admission fee of ₹125 paid via Sikkim e-Payment. QR Pass issued.'
        },
        {
          timestamp: '2026-11-27 10:15',
          actor: 'Pema Bhutia (OP-HZP-004)',
          role: 'Gate Operator',
          action: 'Entry Admitted at Gate',
          remarks: 'Barcode scanned at Gate 1 (Bulbuley Main Entrance). Physical entry authorized for 3 visitors.'
        }
      ]
    },
    {
      ticketNo: 'TK-2026-8092',
      bookingDate: '2026-11-27',
      visitDate: '2026-11-27',
      visitorName: 'Rohan Sharma',
      phone: '+91 94340 55441',
      email: 'rohan.sharma@yahoo.com',
      adults: 3,
      children: 0,
      students: 2,
      totalAmount: 190,
      channel: 'Online Portal',
      paymentMode: 'Net Banking / SBI',
      paymentStatus: 'Paid',
      txnId: 'TXN-HZP-98245',
      status: 'Valid',
      verifiedAt: null,
      verifiedBy: null,
      history: [
        {
          timestamp: '2026-11-27 09:30',
          actor: 'Rohan Sharma',
          role: 'Citizen / Visitor',
          action: 'Online Booking & Payment Confirmed',
          remarks: 'Admission fee of ₹190 paid via SBI Net Banking. QR Pass ready for gate scan.'
        }
      ]
    },
    {
      ticketNo: 'TK-2026-8093',
      bookingDate: '2026-11-27',
      visitDate: '2026-11-27',
      visitorName: 'Ananya Roy',
      phone: '+91 97330 88990',
      email: 'ananya.roy@gmail.com',
      adults: 1,
      children: 2,
      students: 0,
      totalAmount: 100,
      channel: 'Counter (Gate 1)',
      paymentMode: 'Counter Cash / QR',
      paymentStatus: 'Paid',
      txnId: 'CNTR-HZP-1044',
      status: 'Verified',
      verifiedAt: '2026-11-27 11:30 AM',
      verifiedBy: 'OP-HZP-004 (Gate 1)',
      history: [
        {
          timestamp: '2026-11-27 11:28',
          actor: 'Pema Bhutia (OP-HZP-004)',
          role: 'Gate Operator',
          action: 'Counter Ticket Issued',
          remarks: 'Cash collected at Gate 1 Counter. Physical slip with QR generated.'
        },
        {
          timestamp: '2026-11-27 11:30',
          actor: 'Pema Bhutia (OP-HZP-004)',
          role: 'Gate Operator',
          action: 'Entry Admitted at Gate',
          remarks: 'Immediate gate admission validated.'
        }
      ]
    },
    {
      ticketNo: 'TK-2026-8094',
      bookingDate: '2026-11-27',
      visitDate: '2026-11-28',
      visitorName: 'Sonam Lepcha',
      phone: '+91 98320 12345',
      email: 'sonam.lepcha@gmail.com',
      adults: 2,
      children: 0,
      students: 0,
      totalAmount: 100,
      channel: 'Online Portal',
      paymentMode: 'Sikkim e-Payment / UPI',
      paymentStatus: 'Paid',
      txnId: 'TXN-HZP-98310',
      status: 'Valid',
      verifiedAt: null,
      verifiedBy: null,
      history: [
        {
          timestamp: '2026-11-27 16:45',
          actor: 'Sonam Lepcha',
          role: 'Citizen / Visitor',
          action: 'Online Booking & Payment Confirmed',
          remarks: 'Visit scheduled for 2026-11-28. Digital QR pass available in dashboard.'
        }
      ]
    },
    {
      ticketNo: 'TK-2026-8095',
      bookingDate: '2026-11-25',
      visitDate: '2026-11-25',
      visitorName: 'Mingma Sherpa',
      phone: '+91 98001 22334',
      email: 'mingma.s@gmail.com',
      adults: 4,
      children: 2,
      students: 0,
      totalAmount: 250,
      channel: 'Online Portal',
      paymentMode: 'UPI / GooglePay',
      paymentStatus: 'Paid',
      txnId: 'TXN-HZP-97882',
      status: 'Expired',
      verifiedAt: null,
      verifiedBy: null,
      history: [
        {
          timestamp: '2026-11-25 08:20',
          actor: 'Mingma Sherpa',
          role: 'Citizen / Visitor',
          action: 'Online Booking & Payment Confirmed',
          remarks: 'Booked for visit date 2026-11-25.'
        },
        {
          timestamp: '2026-11-25 17:00',
          actor: 'System',
          role: 'Automated Rule',
          action: 'Validity Expired',
          remarks: 'Sanctuary closing hours elapsed without gate admission scan.'
        }
      ]
    }
  ];

  const INITIAL_ADOPTIONS = [
    {
      adoptionId: 'AD-2026-301',
      ownerCitizenId: 'CIT-SONAM-001',
      applicationDate: '2026-11-20',
      donorName: 'Sonam Lepcha',
      donorType: 'Individual Citizen',
      phone: '+91 98320 12345',
      email: 'sonam.lepcha@gmail.com',
      address: 'Development Area, Gangtok, Sikkim',
      animalId: 'red-panda',
      animalIdNo: 'HZP-RP-01',
      animalName: 'Red Panda (Ailurus fulgens)',
      animalBadge: 'State Animal of Sikkim',
      planId: 'monthly',
      durationLabel: 'Monthly Adoption (30 Days)',
      amount: 5000,
      paymentMode: 'Online / e-Payment',
      paymentStatus: 'Paid',
      txnId: 'TXN-ADO-90301',
      startDate: '2026-11-20',
      endDate: '2026-12-20',
      donorMessage: 'Dedicated to the cheerful spirit of our Himalayan forests. May our Red Pandas thrive safely forever!',
      messageStatus: 'Approved',
      adminRemarks: 'Approved for public display on the official Sponsor Wall.',
      certificateNo: 'MCFW/ADO/2026/0001',
      certificateIssueDate: '2026-11-20',
      channel: 'Citizen Portal',
      history: [
        {
          timestamp: '2026-11-20 11:00',
          actor: 'Sonam Lepcha',
          role: 'Citizen Donor',
          action: 'Adoption Application & Contribution Paid',
          remarks: 'Monthly sponsorship fee of ₹5,000 paid. Certificate MCFW/ADO/2026/0001 issued.'
        },
        {
          timestamp: '2026-11-21 15:30',
          actor: 'Dr. T. Norbu',
          role: 'Zoo Admin',
          action: 'Donor Message Approved',
          remarks: 'Message verified and approved for public display on the official Sponsor Wall.'
        }
      ]
    },
    {
      adoptionId: 'AD-2026-302',
      ownerCitizenId: 'CIT-NORBU-002',
      applicationDate: '2026-11-22',
      donorName: 'Norbu Tshering & Family',
      donorType: 'Family Contributor',
      phone: '+91 94341 66778',
      email: 'norbu.tsh@gmail.com',
      address: 'Tadong, Gangtok, Sikkim',
      animalId: 'snow-leopard',
      animalIdNo: 'HZP-SL-02',
      animalName: 'Snow Leopard (Panthera uncia)',
      animalBadge: 'Ghost of the Mountains',
      planId: 'quarterly',
      durationLabel: 'Quarterly Foster (90 Days)',
      amount: 14000,
      paymentMode: 'Online / e-Payment',
      paymentStatus: 'Paid',
      txnId: 'TXN-ADO-90302',
      startDate: '2026-11-22',
      endDate: '2027-02-22',
      donorMessage: 'In loving memory of my late grandfather late T. Tshering, who loved the high altitude wilderness of Sikkim.',
      messageStatus: 'Approved',
      adminRemarks: 'Verified and approved by Zoo Admin.',
      certificateNo: 'MCFW/ADO/2026/0002',
      certificateIssueDate: '2026-11-22',
      channel: 'Citizen Portal',
      history: [
        {
          timestamp: '2026-11-22 14:15',
          actor: 'Norbu Tshering & Family',
          role: 'Citizen Donor',
          action: 'Adoption Application & Contribution Paid',
          remarks: 'Quarterly foster donation of ₹14,000 confirmed. Certificate MCFW/ADO/2026/0002 issued.'
        },
        {
          timestamp: '2026-11-23 10:20',
          actor: 'Dr. T. Norbu',
          role: 'Zoo Admin',
          action: 'Donor Message Approved',
          remarks: 'Memorial citation approved for public recognition.'
        }
      ]
    },
    {
      adoptionId: 'AD-2026-303',
      ownerCitizenId: 'CIT-CORP-003',
      applicationDate: '2026-11-25',
      donorName: 'Sikkim Alpine Travels Pvt. Ltd.',
      donorType: 'Corporate / CSR',
      phone: '+91 98320 88776',
      email: 'csr@sikkimalpine.com',
      address: 'M.G. Marg, Gangtok, Sikkim',
      animalId: 'black-bear',
      animalIdNo: 'HZP-HB-03',
      animalName: 'Himalayan Black Bear (Ursus thibetanus)',
      animalBadge: 'High-Altitude Marvel',
      planId: 'annually',
      durationLabel: 'Annual Patron (365 Days)',
      amount: 45000,
      paymentMode: 'Assisted Cheque / RTGS',
      paymentStatus: 'Paid',
      txnId: 'RTGS-CSR-44103',
      startDate: '2026-11-25',
      endDate: '2027-11-25',
      donorMessage: 'Committed to wildlife conservation and sustainable eco-tourism in Sikkim.',
      messageStatus: 'Pending Approval',
      adminRemarks: 'Under review by Zoo Administrative Officer.',
      certificateNo: 'MCFW/ADO/2026/0003',
      certificateIssueDate: '2026-11-25',
      channel: 'Office / Walk-In / CSR',
      history: [
        {
          timestamp: '2026-11-25 10:45',
          actor: 'Sikkim Alpine Travels Pvt. Ltd.',
          role: 'Corporate Donor',
          action: 'Adoption Application & Contribution Paid',
          remarks: 'Annual Patron contribution of ₹45,000 confirmed via RTGS. Certificate MCFW/ADO/2026/0003 issued.'
        }
      ]
    },
    {
      adoptionId: 'AD-2026-304',
      ownerCitizenId: 'CIT-PASSANG-004',
      applicationDate: '2026-11-26',
      donorName: 'Passang Doma',
      donorType: 'Individual Citizen',
      phone: '+91 97332 44556',
      email: 'passang.doma@outlook.com',
      address: 'Pelling, West Sikkim',
      animalId: 'tibetan-wolf',
      animalIdNo: 'HZP-TW-04',
      animalName: 'Tibetan Wolf (Canis lupus chanco)',
      animalBadge: 'Endangered Predator',
      planId: 'weekly',
      durationLabel: 'Weekly Support (7 Days)',
      amount: 1500,
      paymentMode: 'Cash at Counter',
      paymentStatus: 'Paid',
      txnId: 'CASH-HZP-1104',
      startDate: '2026-11-26',
      endDate: '2026-12-03',
      donorMessage: 'Promoting peaceful coexistence with magnificent carnivores.',
      messageStatus: 'Approved',
      adminRemarks: 'Approved for wall display.',
      certificateNo: 'MCFW/ADO/2026/0004',
      certificateIssueDate: '2026-11-26',
      channel: 'Office / Walk-In / CSR',
      history: [
        {
          timestamp: '2026-11-26 12:10',
          actor: 'Dr. T. Norbu',
          role: 'Zoo Admin',
          action: 'Assisted Adoption Recorded',
          remarks: 'Walk-in cash receipt recorded at Curator Office. Certificate MCFW/ADO/2026/0004 issued.'
        },
        {
          timestamp: '2026-11-26 12:15',
          actor: 'Dr. T. Norbu',
          role: 'Zoo Admin',
          action: 'Donor Message Approved',
          remarks: 'Immediate moderation approval granted.'
        }
      ]
    },
    {
      adoptionId: 'AD-2026-305',
      ownerCitizenId: 'CIT-VIKRAM-005',
      applicationDate: '2026-11-27',
      donorName: 'Vikram Joshi',
      donorType: 'Tourist / Visitor',
      phone: '+91 99110 33445',
      email: 'vikram.j@gmail.com',
      address: 'New Delhi, India',
      animalId: 'red-panda',
      animalIdNo: 'HZP-RP-01',
      animalName: 'Red Panda (Ailurus fulgens)',
      animalBadge: 'State Animal of Sikkim',
      planId: 'monthly',
      durationLabel: 'Monthly Adoption (30 Days)',
      amount: 5000,
      paymentMode: 'Online / e-Payment',
      paymentStatus: 'Paid',
      txnId: 'TXN-ADO-90305',
      startDate: '2026-11-27',
      endDate: '2026-12-27',
      donorMessage: 'Adopted in celebration of my daughter Aisha’s 7th Birthday!',
      messageStatus: 'Pending Approval',
      adminRemarks: 'Fresh submission, awaiting moderator action.',
      certificateNo: 'MCFW/ADO/2026/0005',
      certificateIssueDate: '2026-11-27',
      channel: 'Citizen Portal',
      history: [
        {
          timestamp: '2026-11-27 15:40',
          actor: 'Vikram Joshi',
          role: 'Citizen Donor',
          action: 'Adoption Application & Contribution Paid',
          remarks: 'Monthly donation of ₹5,000 confirmed online. Certificate MCFW/ADO/2026/0005 issued.'
        }
      ]
    },
    {
      adoptionId: 'AD-2026-306',
      ownerCitizenId: 'CIT-SONAM-001',
      applicationDate: '2026-11-28',
      donorName: 'Sonam Lepcha',
      donorType: 'Individual Citizen',
      phone: '+91 98320 12345',
      email: 'sonam.lepcha@gmail.com',
      address: 'Development Area, Gangtok, Sikkim',
      animalId: 'blood-pheasant',
      animalIdNo: 'HZP-BP-06',
      animalName: 'Blood Pheasant (Ithaginis cruentus)',
      animalBadge: 'State Bird of Sikkim',
      planId: 'weekly',
      durationLabel: 'Weekly Support (7 Days)',
      amount: 800,
      paymentMode: 'Online / e-Payment',
      paymentStatus: 'Paid',
      txnId: 'TXN-ADO-90306',
      startDate: '2026-11-28',
      endDate: '2026-12-05',
      donorMessage: 'Supporting the colourful State Bird of Sikkim at the Himalayan Aviary.',
      messageStatus: 'Approved',
      adminRemarks: 'Approved for public Sponsor Wall display.',
      certificateNo: 'MCFW/ADO/2026/0006',
      certificateIssueDate: '2026-11-28',
      channel: 'Citizen Portal',
      history: [
        {
          timestamp: '2026-11-28 10:15',
          actor: 'Sonam Lepcha',
          role: 'Citizen Donor',
          action: 'Adoption Application & Contribution Paid',
          remarks: 'Weekly support contribution of ₹800 confirmed online. Certificate MCFW/ADO/2026/0006 issued.'
        }
      ]
    },
    {
      adoptionId: 'AD-2026-307',
      ownerCitizenId: 'CIT-SONAM-001',
      applicationDate: '2026-11-29',
      donorName: 'Sonam Lepcha',
      donorType: 'Family Contributor',
      phone: '+91 98320 12345',
      email: 'sonam.lepcha@gmail.com',
      address: 'Development Area, Gangtok, Sikkim',
      animalId: 'blue-sheep',
      animalIdNo: 'HZP-BS-05',
      animalName: 'Bharal / Blue Sheep (Pseudois nayaur)',
      animalBadge: 'Cliff Dweller',
      planId: 'monthly',
      durationLabel: 'Monthly Adoption (30 Days)',
      amount: 3500,
      paymentMode: 'Online / e-Payment',
      paymentStatus: 'Pending Payment',
      status: 'Pending Payment',
      txnId: null,
      startDate: '2026-11-29',
      endDate: '2026-12-29',
      donorMessage: 'Awaiting bank payment confirmation for Bharal adoption.',
      messageStatus: 'Pending Approval',
      adminRemarks: 'Payment not yet confirmed. Certificate will be issued only after confirmed payment.',
      certificateNo: null,
      certificateIssueDate: null,
      channel: 'Citizen Portal',
      history: [
        {
          timestamp: '2026-11-29 09:20',
          actor: 'Sonam Lepcha',
          role: 'Citizen Donor',
          action: 'Adoption Initiated (Payment Pending)',
          remarks: 'Contribution of ₹3,500 pending payment confirmation. No certificate generated.'
        }
      ]
    }
  ];

  const INITIAL_REQUESTS = [
    {
      requestId: 'SR-2026-101',
      ownerCitizenId: 'CIT-SONAM-001',
      requestDate: '2026-11-21',
      applicantName: 'Sonam Lepcha',
      phone: '+91 98320 12345',
      email: 'sonam.lepcha@gmail.com',
      requestType: 'name_baby',
      requestTypeLabel: 'Target Baby Animal (Ceremonial Naming)',
      proposedName: 'Kanchen (Snow Cub)',
      animalTarget: 'Snow Leopard Cub (Born Oct 2026)',
      targetAnimalId: 'snow-leopard',
      donationAmount: 10000,
      paymentMode: 'Online / e-Payment',
      paymentStatus: 'Paid',
      txnId: 'TXN-SR-80101',
      status: 'Approved',
      donorMessage: 'Dedicated to the snow peaks of Khangchendzonga and peaceful wildlife coexistence in Sikkim.',
      messageStatus: 'Approved',
      wallConsent: true,
      adminRemarks: 'Naming proposal accepted by State Wildlife Advisory Board. Formal naming plaque will be unveiled on Dec 5.',
      certificateNo: 'MCFW/SR/2026/0001',
      certificateIssueDate: '2026-11-21',
      channel: 'Citizen Portal',
      history: [
        {
          timestamp: '2026-11-21 12:15',
          actor: 'Sonam Lepcha',
          role: 'Citizen Applicant',
          action: 'Special Request Submitted & Paid',
          remarks: 'Proposed ceremonial name "Kanchen" for newly born Snow Leopard Cub. Contribution ₹10,000 paid. Certificate MCFW/SR/2026/0001 issued.'
        },
        {
          timestamp: '2026-11-23 11:00',
          actor: 'Dr. T. Norbu',
          role: 'Zoo Admin',
          action: 'Status Changed: Under Review',
          remarks: 'Proposal placed before State Wildlife Advisory Board for ceremonial vetting.'
        },
        {
          timestamp: '2026-11-25 14:00',
          actor: 'Dr. T. Norbu',
          role: 'Zoo Admin',
          action: 'Status Changed: Approved / Sanctioned',
          remarks: 'Naming proposal accepted by State Wildlife Advisory Board. Formal naming plaque will be unveiled on Dec 5.'
        }
      ]
    },
    {
      requestId: 'SR-2026-102',
      ownerCitizenId: 'CIT-TNA-006',
      requestDate: '2026-11-24',
      applicantName: 'Tashi Namgyal Academy Eco-Club',
      phone: '+91 98320 99881',
      email: 'ecoclub@tna.edu.in',
      requestType: 'foster_safari',
      requestTypeLabel: 'Custom Foster & Eco-Club Safari',
      proposedName: 'Guided Educational Safari (50 Students)',
      animalTarget: 'Guided Eco-Club Educational Tour (Up to 50 Students)',
      targetAnimalId: null,
      donationAmount: 7500,
      paymentMode: 'Online / e-Payment',
      paymentStatus: 'Paid',
      txnId: 'TXN-SR-80102',
      status: 'Under Review',
      donorMessage: 'Inspiring young Sikkimese students to cherish high-altitude Himalayan biodiversity.',
      messageStatus: 'Pending Approval',
      wallConsent: true,
      adminRemarks: 'Curator inspecting date availability with Senior Veterinary Officer.',
      certificateNo: 'MCFW/SR/2026/0002',
      certificateIssueDate: '2026-11-24',
      channel: 'Citizen Portal',
      history: [
        {
          timestamp: '2026-11-24 09:30',
          actor: 'Tashi Namgyal Academy Eco-Club',
          role: 'Applicant Institution',
          action: 'Special Request Submitted & Paid',
          remarks: 'Educational Safari request for 50 students. Contribution ₹7,500 recorded. Certificate MCFW/SR/2026/0002 issued.'
        },
        {
          timestamp: '2026-11-25 10:00',
          actor: 'Dr. T. Norbu',
          role: 'Zoo Admin',
          action: 'Status Changed: Under Review',
          remarks: 'Curator inspecting date availability with Senior Veterinary Officer.'
        }
      ]
    },
    {
      requestId: 'SR-2026-103',
      ownerCitizenId: 'CIT-DENZONG-007',
      requestDate: '2026-11-26',
      applicantName: 'Denzong Eco-Solutions Pvt. Ltd.',
      phone: '+91 94340 77665',
      email: 'csr@denzong.org',
      requestType: 'csr_enrichment',
      requestTypeLabel: 'Corporate CSR Enclosure Enrichment',
      proposedName: 'Winter Heating & Climbing Wooden Log Setup',
      animalTarget: 'Winter Thermal Lamp & Climbing Log (Red Panda Habitat No. 2)',
      targetAnimalId: 'red-panda',
      donationAmount: 25000,
      paymentMode: 'Assisted Cheque / RTGS',
      paymentStatus: 'Paid',
      txnId: 'RTGS-SR-80103',
      status: 'Approved',
      donorMessage: 'Promoting corporate environmental stewardship for Sikkim’s iconic red panda sanctuaries.',
      messageStatus: 'Approved',
      wallConsent: true,
      adminRemarks: 'Procurement sanction granted. Installation scheduled for next week.',
      certificateNo: 'MCFW/SR/2026/0003',
      certificateIssueDate: '2026-11-26',
      channel: 'Office / Walk-In / CSR',
      history: [
        {
          timestamp: '2026-11-26 14:20',
          actor: 'Dr. T. Norbu',
          role: 'Zoo Admin',
          action: 'Assisted Special Request Recorded',
          remarks: 'Corporate CSR contribution of ₹25,000 confirmed via RTGS. Certificate MCFW/SR/2026/0003 issued.'
        },
        {
          timestamp: '2026-11-27 11:30',
          actor: 'Dr. T. Norbu',
          role: 'Zoo Admin',
          action: 'Status Changed: Approved / Sanctioned',
          remarks: 'Procurement sanction granted. Installation scheduled for next week.'
        }
      ]
    },
    {
      requestId: 'SR-2026-104',
      ownerCitizenId: 'CIT-SONAM-001',
      requestDate: '2026-11-28',
      applicantName: 'Sonam Lepcha',
      phone: '+91 98320 12345',
      email: 'sonam.lepcha@gmail.com',
      requestType: 'memorial_bench',
      requestTypeLabel: 'Memorial Tree / Enclosure Bench',
      proposedName: 'In Memory of Late Dawa Lepcha — Bulbuley Viewpoint',
      animalTarget: 'Eco Memorial Teak Wood Bench (Bulbuley Viewpoint)',
      targetAnimalId: null,
      donationAmount: 15000,
      paymentMode: 'Online / e-Payment',
      paymentStatus: 'Paid',
      txnId: 'TXN-SR-80104',
      status: 'Under Review',
      donorMessage: 'For all visitors who pause to admire Sikkim’s forests and quiet mountain heritage.',
      messageStatus: 'Pending Approval',
      wallConsent: true,
      adminRemarks: 'Contribution confirmed. Donor message queued separately for Sponsor Wall moderation.',
      certificateNo: 'MCFW/SR/2026/0004',
      certificateIssueDate: '2026-11-28',
      channel: 'Citizen Portal',
      history: [
        {
          timestamp: '2026-11-28 11:10',
          actor: 'Sonam Lepcha',
          role: 'Citizen Applicant',
          action: 'Special Request Submitted & Paid',
          remarks: 'Contribution of ₹15,000 confirmed online for Eco Memorial Teak Wood Bench. Certificate MCFW/SR/2026/0004 issued.'
        }
      ]
    },
    {
      requestId: 'SR-2026-105',
      ownerCitizenId: 'CIT-SONAM-001',
      requestDate: '2026-11-29',
      applicantName: 'Sonam Lepcha',
      phone: '+91 98320 12345',
      email: 'sonam.lepcha@gmail.com',
      requestType: 'foster_safari',
      requestTypeLabel: 'Custom Foster & Eco-Club Safari',
      proposedName: 'Botanical Field Walk Request',
      animalTarget: 'Specialised Botanical & Fauna Research Excursion',
      targetAnimalId: null,
      donationAmount: 12500,
      paymentMode: 'Online / e-Payment',
      paymentStatus: 'Failed',
      txnId: null,
      status: 'Payment Failed',
      donorMessage: 'Payment transaction timed out before bank confirmation.',
      messageStatus: 'Pending Approval',
      wallConsent: false,
      adminRemarks: 'Payment failed. Certificate cannot be generated until payment is confirmed.',
      certificateNo: null,
      certificateIssueDate: null,
      channel: 'Citizen Portal',
      history: [
        {
          timestamp: '2026-11-29 10:05',
          actor: 'Sonam Lepcha',
          role: 'Citizen Applicant',
          action: 'Payment Failed',
          remarks: 'Online payment attempt failed. No certificate generated.'
        }
      ]
    }
  ];

  const INITIAL_EXPENSES = [
    {
      expenseId: 'EXP-2026-501',
      expenseDate: '2026-11-27',
      category: 'Animal Feed & Nutrition',
      description: 'Fresh bamboo shoots, apples, and specialised high-fiber formula biscuits for Red Panda enclosures.',
      amount: 4200,
      voucherRef: 'VCH-HZP-892',
      recordedBy: 'Dr. T. Norbu (Zoo Admin)',
      donorFundSource: 'Public Adoption Pool'
    },
    {
      expenseId: 'EXP-2026-502',
      expenseDate: '2026-11-26',
      category: 'Veterinary Medicines & Vaccines',
      description: 'Deworming kits and regular bi-annual booster vaccines for captive carnivores.',
      amount: 8500,
      voucherRef: 'VCH-HZP-890',
      recordedBy: 'Dr. T. Norbu (Zoo Admin)',
      donorFundSource: 'Donor CSR Fund'
    },
    {
      expenseId: 'EXP-2026-503',
      expenseDate: '2026-11-25',
      category: 'Enclosure Repair & Enrichment',
      description: 'Wooden perches, shade netting, and rope swings installed in Himalayan Black Bear moat.',
      amount: 6200,
      voucherRef: 'VCH-HZP-885',
      recordedBy: 'Dr. T. Norbu (Zoo Admin)',
      donorFundSource: 'Special Request Donation (Denzong CSR)'
    },
    {
      expenseId: 'EXP-2026-504',
      expenseDate: '2026-11-24',
      category: 'Winter Heating & Thermal Care',
      description: 'Infrared heating lamps replacement in aviary and pheasant brooders.',
      amount: 3800,
      voucherRef: 'VCH-HZP-881',
      recordedBy: 'Dr. T. Norbu (Zoo Admin)',
      donorFundSource: 'Adoption Pool'
    }
  ];

  const INITIAL_CMS = {
    about: {
      title: 'Himalayan Zoological Park (HZP), Bulbuley',
      subtitle: 'First High Altitude Zoological Park in India established in 1992',
      elevation: '6,500 ft to 8,000 ft',
      area: '205 Hectares',
      established: '1992',
      description: 'Perched in the lush hill slopes of Bulbuley overlooking Mount Khangchendzonga, Himalayan Zoological Park is dedicated to ex-situ conservation, captive breeding of endangered Himalayan fauna, and immersive public wildlife education.',
      timings: '09:00 AM – 04:30 PM (Closed on Thursdays)',
      entryRule: 'Plastic-free and strictly pedestrian-friendly natural sanctuary.'
    },
    animals: [
      { id: 'red-panda', name: 'Red Panda (Ailurus fulgens)', commonName: 'Red Panda', localName: 'Haapre', status: 'Endangered', category: 'Carnivora', diet: 'Herbivorous / Bamboo Specialist', image: 'assets/images/red-panda-tree.jpg' },
      { id: 'snow-leopard', name: 'Snow Leopard (Panthera uncia)', commonName: 'Snow Leopard', localName: 'Sah', status: 'Vulnerable', category: 'Carnivora', diet: 'Carnivorous', image: 'assets/images/snow-leopard.jpg' },
      { id: 'black-bear', name: 'Himalayan Black Bear (Ursus thibetanus)', commonName: 'Himalayan Black Bear', localName: 'Dom', status: 'Vulnerable', category: 'Omnivora', diet: 'Omnivorous', image: 'assets/images/himalayan-bear.jpg' },
      { id: 'tibetan-wolf', name: 'Tibetan Wolf (Canis lupus chanco)', commonName: 'Tibetan Wolf', localName: 'Chanku', status: 'Endangered', category: 'Carnivora', diet: 'Carnivorous', image: 'assets/images/tibetan-wolf.jpg' },
      { id: 'blue-sheep', name: 'Bharal / Blue Sheep (Pseudois nayaur)', commonName: 'Blue Sheep', localName: 'Na', status: 'Least Concern', category: 'Herbivora', diet: 'Herbivorous', image: 'assets/images/blue-sheep.jpg' },
      { id: 'blood-pheasant', name: 'Blood Pheasant (Ithaginis cruentus)', commonName: 'Blood Pheasant (State Bird)', localName: 'Chilimey', status: 'Least Concern', category: 'Aves', diet: 'Granivorous / Insectivorous', image: 'assets/images/blood-pheasant.jpg' }
    ]
  };

  const INITIAL_NOTIFICATIONS = [
    {
      id: 'NOTIF-101',
      recipientRole: 'citizen',
      title: 'Donor Message Approved',
      message: 'Your personal donor citation for Red Panda (AD-2026-301) has been approved by Zoo Admin and is now live on the official Sponsor Wall.',
      timestamp: '2026-11-21 15:30',
      type: 'success',
      link: 'dashboard.html?tab=tab-sponsor-wall&donor=AD-2026-301',
      isRead: false
    },
    {
      id: 'NOTIF-102',
      recipientRole: 'citizen',
      title: 'Special Request Approved',
      message: 'Ceremonial Naming Request SR-2026-101 ("Kanchen" for Snow Leopard Cub) was approved by State Wildlife Advisory Board.',
      timestamp: '2026-11-25 14:00',
      type: 'info',
      link: 'dashboard.html?tab=tab-my-requests',
      isRead: false
    },
    {
      id: 'NOTIF-103',
      recipientRole: 'citizen',
      title: 'Zoo Entry Pass Ready',
      message: 'Your Zoo Admission Ticket TK-2026-8094 is valid for entry on 2026-11-28. Keep digital QR pass ready at Gate No. 1.',
      timestamp: '2026-11-27 16:45',
      type: 'primary',
      link: 'dashboard.html?tab=tab-my-tickets',
      isRead: true
    },
    {
      id: 'NOTIF-201',
      recipientRole: 'zoo-admin',
      title: 'New Special Request Pending Review',
      message: 'Tashi Namgyal Academy Eco-Club submitted an Educational Safari application (SR-2026-102). Awaiting curator review.',
      timestamp: '2026-11-24 09:30',
      type: 'warning',
      link: 'dashboard-zoo-admin.html?tab=tab-special-requests',
      isRead: false
    },
    {
      id: 'NOTIF-202',
      recipientRole: 'zoo-admin',
      title: 'Donor Message Needs Moderation',
      message: 'New adoption AD-2026-305 for Red Panda by Vikram Joshi contains a message awaiting Sponsor Wall approval.',
      timestamp: '2026-11-27 15:40',
      type: 'warning',
      link: 'dashboard-zoo-admin.html?tab=tab-moderation',
      isRead: false
    },
    {
      id: 'NOTIF-301',
      recipientRole: 'operator',
      title: 'Gate Operations Alert',
      message: 'High footfall expected for weekend sanctuary visits. Verify valid visitor QR barcodes before permitting turnstile entry.',
      timestamp: '2026-11-27 08:30',
      type: 'info',
      link: 'dashboard-operator.html?tab=tab-scan-tickets',
      isRead: false
    },
    {
      id: 'NOTIF-401',
      recipientRole: 'dept-admin',
      title: 'Monthly Conservation Collections Milestone',
      message: 'Total combined conservation fund collections (Tickets, Adoptions, CSR) reached ₹1,13,765 for November 2026.',
      timestamp: '2026-11-27 17:00',
      type: 'success',
      link: 'dashboard-dept-admin.html?tab=tab-dept-revenue',
      isRead: false
    }
  ];

  // Helper functions
  function getStorage(key, fallback) {
    try {
      const data = localStorage.getItem(key);
      return data ? JSON.parse(data) : fallback;
    } catch (e) {
      console.warn('LocalStorage access error:', e);
      return fallback;
    }
  }

  function setStorage(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (e) {
      console.warn('LocalStorage write error:', e);
    }
  }

  function formatDateTime(d) {
    const date = d || new Date();
    const pad = n => String(n).padStart(2, '0');
    const yyyy = date.getFullYear();
    const mm = pad(date.getMonth() + 1);
    const dd = pad(date.getDate());
    const hh = pad(date.getHours());
    const min = pad(date.getMinutes());
    return `${yyyy}-${mm}-${dd} ${hh}:${min}`;
  }

  function isRecordPaidOrConfirmed(record) {
    if (!record) return false;
    const payStatus = String(record.paymentStatus || '').trim().toLowerCase();
    const appStatus = String(record.status || '').trim().toLowerCase();
    const blockedStatuses = ['rejected', 'cancelled', 'canceled', 'failed', 'payment failed', 'pending payment', 'unpaid', 'draft'];
    if (blockedStatuses.includes(appStatus)) return false;
    if (blockedStatuses.includes(payStatus)) return false;
    const validPayStatuses = ['paid', 'confirmed', 'collected', 'completed', 'verified'];
    return validPayStatuses.includes(payStatus);
  }

  function isCitizenOwnerRecord(record) {
    if (!record) return false;
    if (record.ownerCitizenId) {
      return record.ownerCitizenId === ACTIVE_CITIZEN_ID;
    }
    const name = (record.donorName || record.applicantName || '').trim().toLowerCase();
    const email = (record.email || '').trim().toLowerCase();
    return name === ACTIVE_CITIZEN_NAME.toLowerCase() || email === ACTIVE_CITIZEN_EMAIL.toLowerCase();
  }

  function getYearFromDateString(dateStr) {
    if (dateStr && /^\d{4}/.test(String(dateStr))) {
      return String(dateStr).slice(0, 4);
    }
    return String(new Date().getFullYear());
  }

  function buildCertificateFileName(type, certNo) {
    const safeNo = String(certNo || 'CERT').replace(/[^A-Za-z0-9_-]+/g, '-').replace(/^-+|-+$/g, '');
    if (type === 'special_request') {
      return `My-Child-from-Wild-Special-Request-Certificate-${safeNo}.pdf`;
    }
    return `My-Child-from-Wild-Adoption-Certificate-${safeNo}.pdf`;
  }

  function isValidCertNumberFormat(certNo, type) {
    if (!certNo || typeof certNo !== 'string') return false;
    const code = type === 'special_request' ? CERTIFICATE_CONFIG.specialRequestCode : CERTIFICATE_CONFIG.adoptionCode;
    const regex = new RegExp(`^${CERTIFICATE_CONFIG.prefix}/${code}/\\d{4}/\\d{${CERTIFICATE_CONFIG.sequenceDigits},}$`);
    return regex.test(certNo.trim());
  }

  function generateNextUniqueCertNo(type, dateStr, existingCertSet) {
    const year = getYearFromDateString(dateStr);
    const code = type === 'special_request' ? CERTIFICATE_CONFIG.specialRequestCode : CERTIFICATE_CONFIG.adoptionCode;
    const prefix = `${CERTIFICATE_CONFIG.prefix}/${code}/${year}/`;
    let maxSeq = 0;

    existingCertSet.forEach(num => {
      if (typeof num === 'string' && num.startsWith(prefix)) {
        const seqPart = parseInt(num.slice(prefix.length), 10);
        if (!isNaN(seqPart) && seqPart > maxSeq) {
          maxSeq = seqPart;
        }
      }
    });

    let nextSeq = maxSeq + 1;
    let candidate = prefix + String(nextSeq).padStart(CERTIFICATE_CONFIG.sequenceDigits, '0');
    while (existingCertSet.has(candidate)) {
      nextSeq += 1;
      candidate = prefix + String(nextSeq).padStart(CERTIFICATE_CONFIG.sequenceDigits, '0');
    }
    existingCertSet.add(candidate);
    return candidate;
  }

  function buildMetadataFromRecord(type, record, docSeqIndex) {
    const isReq = type === 'special_request';
    const appId = isReq ? record.requestId : record.adoptionId;
    const certNo = record.certificateNo;
    const issueDate = record.certificateIssueDate || (isReq ? record.requestDate : record.applicationDate) || new Date().toISOString().split('T')[0];
    const year = getYearFromDateString(issueDate);
    const docId = record.documentId || `DOC-${CERTIFICATE_CONFIG.prefix}-${year}-${String(docSeqIndex || 1).padStart(4, '0')}`;

    return {
      documentId: docId,
      applicationId: appId,
      applicationType: isReq ? 'Special Request' : 'Animal Adoption',
      recordKind: isReq ? 'special_request' : 'adoption',
      certificateNumber: certNo,
      certificateType: isReq ? 'Special Request Certificate' : 'Adoption Certificate',
      applicantName: isReq ? record.applicantName : record.donorName,
      contributionAmount: Number(isReq ? record.donationAmount : record.amount) || 0,
      paymentReference: record.txnId || record.paymentMode || 'Confirmed Collection',
      issueDate: issueDate,
      documentStatus: 'Issued',
      fileName: buildCertificateFileName(type, certNo),
      documentVersion: '1.0',
      createdDate: record.certificateCreatedDate || (issueDate + ' 10:00')
    };
  }

  // Engine API
  const WildlifeData = {
    // Tickets
    getTickets: function () {
      return getStorage(STORAGE_KEY_TICKETS, INITIAL_TICKETS);
    },
    getTicketByNo: function (ticketNo) {
      if (!ticketNo) return null;
      const clean = ticketNo.trim().toUpperCase();
      const tickets = this.getTickets();
      return tickets.find(t => t.ticketNo.toUpperCase() === clean) || null;
    },
    getTicketVehicles: function (ticket) {
      if (!ticket) return [];
      if (Array.isArray(ticket.vehicles) && ticket.vehicles.length > 0) {
        return ticket.vehicles
          .filter(v => v && (v.regNo || v.typeLabel))
          .map(v => ({
            typeId: v.typeId || '',
            typeLabel: String(v.typeLabel || 'Vehicle').trim(),
            rate: Number(v.rate) || 0,
            regNo: String(v.regNo || '').trim().toUpperCase()
          }));
      }
      const raw = String(ticket.parkingDetails || '').trim();
      if (!raw || raw.toLowerCase() === 'none' || raw.toLowerCase() === 'none required') {
        return [];
      }
      return raw
        .split(/[,;]+/)
        .map(part => part.trim())
        .filter(Boolean)
        .map(part => {
          const match = part.match(/^(.*?)\s*\(([^)]+)\)\s*$/);
          if (match) {
            return {
              typeId: '',
              typeLabel: match[1].trim() || 'Vehicle',
              rate: 0,
              regNo: match[2].trim().toUpperCase()
            };
          }
          return {
            typeId: '',
            typeLabel: 'Vehicle',
            rate: 0,
            regNo: part.toUpperCase()
          };
        });
    },
    renderTicketVehiclesTableHtml: function (ticket) {
      const vehicles = this.getTicketVehicles(ticket);
      if (!vehicles.length) return '';
      const esc = s => String(s == null ? '' : s)
        .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
      const rowsHtml = vehicles.map((v, idx) => `
        <tr>
          <td class="text-center">${idx + 1}</td>
          <td>${esc(v.typeLabel)}</td>
          <td class="font-monospace fw-bold text-dark">${esc(v.regNo)}</td>
        </tr>
      `).join('');
      return `
        <div class="text-start ticket-vehicle-section">
          <div class="fw-bold small text-dark mb-1">
            <i class="bi bi-car-front-fill text-primary me-1"></i>Vehicle / Parking Details
          </div>
          <div class="table-responsive">
            <table class="table table-bordered table-sm small mb-0 bg-white">
              <thead class="table-light">
                <tr>
                  <th style="width: 12%;" class="text-center">S.No.</th>
                  <th>Vehicle Type</th>
                  <th>Vehicle Registration Number</th>
                </tr>
              </thead>
              <tbody>${rowsHtml}</tbody>
            </table>
          </div>
        </div>
      `;
    },
    renderTicketVehiclesCellHtml: function (ticket) {
      const vehicles = this.getTicketVehicles(ticket);
      if (!vehicles.length) {
        return '<span class="text-muted">No Parking</span>';
      }
      const esc = s => String(s == null ? '' : s)
        .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
      const fullTooltip = esc(vehicles.map(v => `${v.typeLabel} (${v.regNo})`).join(', '));
      if (vehicles.length <= 2) {
        return `<div class="d-flex flex-wrap gap-1" title="${fullTooltip}">${vehicles.map(v =>
          `<span class="badge bg-light text-dark border font-monospace">${esc(v.regNo)}</span>`
        ).join('')}</div>`;
      }
      const extraCount = vehicles.length - 1;
      return `<div class="d-flex flex-wrap align-items-center gap-1" title="${fullTooltip}">
        <span class="badge bg-light text-dark border font-monospace">${esc(vehicles[0].regNo)}</span>
        <span class="badge bg-primary-subtle text-primary border border-primary-subtle">+${extraCount} more</span>
      </div>`;
    },
    bookTicket: function (ticketData) {
      const tickets = this.getTickets();
      const nextId = 'TK-2026-' + (8090 + tickets.length + 1);
      const timestamp = formatDateTime(new Date());

      const normalizedVehicles = Array.isArray(ticketData.vehicles)
        ? ticketData.vehicles
            .filter(v => v && (v.regNo || v.typeLabel))
            .map(v => ({
              typeId: v.typeId || '',
              typeLabel: String(v.typeLabel || 'Vehicle').trim(),
              rate: Number(v.rate) || 0,
              regNo: String(v.regNo || '').trim().toUpperCase()
            }))
        : [];

      const computedParkingDetails = ticketData.parkingDetails
        || (normalizedVehicles.length > 0
          ? normalizedVehicles.map(v => `${v.typeLabel} (${v.regNo})`).join(', ')
          : null);

      const hasParking = normalizedVehicles.length > 0 || Boolean(computedParkingDetails);
      const computedParkingFee = typeof ticketData.parkingFee === 'number'
        ? ticketData.parkingFee
        : normalizedVehicles.reduce((sum, v) => sum + (Number(v.rate) || 0), 0);

      const historyItem = {
        timestamp: timestamp,
        actor: ticketData.visitorName || 'Citizen / Visitor',
        role: ticketData.channel === 'Counter (Gate 1)' ? 'Gate Operator' : 'Citizen / Visitor',
        action: ticketData.channel === 'Counter (Gate 1)' ? 'Counter Ticket Issued' : 'Online Booking & Payment Confirmed',
        remarks: `Booked for visit date ${ticketData.visitDate}. Amount ₹${ticketData.totalAmount || 0} confirmed via ${ticketData.paymentMode || 'e-Payment'}.`
      };

      const newTicket = Object.assign({
        ticketNo: nextId,
        bookingDate: new Date().toISOString().split('T')[0],
        status: 'Valid',
        paymentStatus: 'Paid',
        verifiedAt: null,
        verifiedBy: null,
        history: [historyItem]
      }, ticketData, {
        parkingRequired: hasParking,
        parkingFee: computedParkingFee,
        vehicles: normalizedVehicles,
        parkingDetails: computedParkingDetails
      });

      tickets.unshift(newTicket);
      setStorage(STORAGE_KEY_TICKETS, tickets);

      // Trigger in-app notification
      this.addNotification({
        recipientRole: 'citizen',
        title: 'Ticket Booked Successfully',
        message: `Your admission ticket ${newTicket.ticketNo} has been issued for visit on ${newTicket.visitDate}.`,
        type: 'success',
        link: 'dashboard.html?tab=tab-my-tickets'
      });

      return newTicket;
    },
    verifyTicket: function (ticketNo, operatorId) {
      const tickets = this.getTickets();
      const clean = (ticketNo || '').trim().toUpperCase();
      const index = tickets.findIndex(t => t.ticketNo.toUpperCase() === clean);
      
      if (index === -1) {
        return { success: false, code: 'INVALID', message: 'Ticket Number not found in system. Please check input.' };
      }

      const ticket = tickets[index];

      if (ticket.status === 'Verified') {
        return {
          success: false,
          code: 'ALREADY_VERIFIED',
          message: `Ticket already verified on ${ticket.verifiedAt} by ${ticket.verifiedBy}. Duplicate entry prohibited.`,
          ticket: ticket
        };
      }

      if (ticket.status === 'Expired') {
        return {
          success: false,
          code: 'EXPIRED',
          message: `This ticket has expired (validity was ${ticket.visitDate}).`,
          ticket: ticket
        };
      }

      // Mark verified
      const now = new Date();
      const timeStr = formatDateTime(now);
      const opName = operatorId || 'Pema Bhutia (OP-HZP-004)';
      ticket.status = 'Verified';
      ticket.verifiedAt = timeStr;
      ticket.verifiedBy = opName;
      
      if (!Array.isArray(ticket.history)) {
        ticket.history = [];
      }
      ticket.history.push({
        timestamp: timeStr,
        actor: opName,
        role: 'Gate Operator',
        action: 'Entry Admitted at Gate',
        remarks: `Gate barcode verified. Physical admission granted for ${ticket.adults || 0} adults, ${ticket.children || 0} children.`
      });

      tickets[index] = ticket;
      setStorage(STORAGE_KEY_TICKETS, tickets);

      // Citizen notification
      this.addNotification({
        recipientRole: 'citizen',
        title: 'Entry Verified at Gate',
        message: `Your admission pass ${ticket.ticketNo} was verified at Gate 1 on ${timeStr}. Enjoy your tour of Himalayan Zoological Park!`,
        type: 'primary',
        link: 'dashboard.html?tab=tab-my-tickets'
      });

      return {
        success: true,
        code: 'VERIFIED',
        message: 'Ticket verified successfully. Visitor granted access to Himalayan Zoological Park.',
        ticket: ticket
      };
    },

    // Adoptions
    getAdoptions: function () {
      return getStorage(STORAGE_KEY_ADOPTIONS, INITIAL_ADOPTIONS);
    },
    getAdoptionById: function (adoptionId) {
      if (!adoptionId) return null;
      const clean = adoptionId.trim().toUpperCase();
      const adoptions = this.getAdoptions();
      return adoptions.find(a => a.adoptionId.toUpperCase() === clean) || null;
    },
    getApprovedAdoptions: function () {
      return this.getAdoptions().filter(a => a.messageStatus === 'Approved');
    },
    // Unified Sponsor Wall contributions (Adoptions + Special Requests — Paid/Confirmed only)
    getApprovedSponsorWallContributions: function () {
      const adoptions = this.getAdoptions().filter(a => isRecordPaidOrConfirmed(a)).map(a => {
        let displayMessage = a.donorMessage;
        let isGeneric = false;
        if (a.messageStatus === 'Rejected' || !a.donorMessage) {
          displayMessage = `Proud wildlife guardian supporting the nutrition and habitat care of ${a.animalName.split('(')[0]}.`;
          isGeneric = true;
        } else if (a.messageStatus === 'Pending Approval') {
          displayMessage = `Wildlife adoption registered for ${a.animalName.split('(')[0]}. Message currently under review by Zoo Admin.`;
          isGeneric = true;
        }
        return {
          id: a.adoptionId,
          type: 'adoption',
          donorName: a.donorName,
          category: (a.donorType || 'Individual').toLowerCase().includes('corporate') ? 'corporate' :
            ((a.donorType || '').toLowerCase().includes('school') || (a.donorType || '').toLowerCase().includes('eco') ? 'schools' : 'individual'),
          donorType: a.donorType || 'Citizen Guardian',
          animalOrTarget: a.animalName.split('(')[0].trim(),
          planOrScope: a.durationLabel,
          amount: a.amount,
          date: a.applicationDate || a.startDate,
          message: displayMessage,
          messageStatus: a.messageStatus,
          isGeneric: isGeneric,
          wallConsent: a.wallConsent !== false
        };
      });

      const requests = this.getSpecialRequests().filter(r => isRecordPaidOrConfirmed(r)).map(r => {
        const resolvedMsgStatus = r.messageStatus || 'Pending Approval';
        let displayMessage = r.donorMessage;
        let isGeneric = false;
        if (resolvedMsgStatus !== 'Approved' || !r.donorMessage) {
          displayMessage = `Thank you for supporting wildlife care and conservation (${r.animalTarget || r.proposedName || 'My Child from Wild'}) at Himalayan Zoological Park, Sikkim.`;
          isGeneric = true;
        }
        const catLower = (r.requestType || '').toLowerCase();
        return {
          id: r.requestId,
          type: 'special_request',
          donorName: r.applicantName,
          category: catLower.includes('csr') ? 'corporate' :
            (catLower.includes('safari') || (r.applicantName || '').toLowerCase().includes('academy') || (r.applicantName || '').toLowerCase().includes('club') ? 'schools' : 'individual'),
          donorType: r.requestTypeLabel || 'Special Contributor',
          animalOrTarget: r.animalTarget || r.proposedName,
          planOrScope: r.proposedName || r.requestTypeLabel,
          amount: r.donationAmount,
          date: r.requestDate,
          message: displayMessage,
          messageStatus: resolvedMsgStatus,
          isGeneric: isGeneric,
          wallConsent: r.wallConsent !== false
        };
      });

      return [...adoptions, ...requests];
    },
    getCitizenAdoptions: function () {
      return this.getAdoptions().filter(a => isCitizenOwnerRecord(a));
    },
    adoptAnimal: function (adoptionData) {
      const adoptions = this.getAdoptions();
      const nextNum = 300 + adoptions.length + 1;
      const nextId = 'AD-2026-' + nextNum;
      const todayStr = new Date().toISOString().split('T')[0];
      const timestamp = formatDateTime(new Date());
      const animalMeta = ANIMAL_IDENTIFICATION_MAP[adoptionData.animalId] || {};

      const isCitizenPortal = !adoptionData.channel || adoptionData.channel === 'Citizen Portal';
      const resolvedOwnerId = adoptionData.ownerCitizenId || (isCitizenPortal ? ACTIVE_CITIZEN_ID :
        ((adoptionData.email || '').toLowerCase() === ACTIVE_CITIZEN_EMAIL ? ACTIVE_CITIZEN_ID : 'CIT-ASSIST-' + nextNum));

      const draftAdoption = Object.assign({
        adoptionId: nextId,
        ownerCitizenId: resolvedOwnerId,
        applicationDate: todayStr,
        animalIdNo: animalMeta.animalIdNo || null,
        messageStatus: 'Pending Approval',
        paymentStatus: 'Paid',
        paymentMode: adoptionData.paymentMode || 'Online / e-Payment',
        txnId: adoptionData.txnId || ('TXN-ADO-' + Math.floor(10000 + Math.random() * 90000)),
        adminRemarks: 'Fresh adoption submitted. Under review by Zoo Admin for Sponsor Wall publication.',
        certificateNo: null,
        certificateIssueDate: null,
        channel: 'Citizen Portal'
      }, adoptionData);

      const eligible = isRecordPaidOrConfirmed(draftAdoption);
      if (eligible) {
        const existingCertSet = this._collectAllCertNumbers();
        draftAdoption.certificateNo = generateNextUniqueCertNo('adoption', draftAdoption.applicationDate, existingCertSet);
        draftAdoption.certificateIssueDate = draftAdoption.applicationDate;
      } else {
        draftAdoption.certificateNo = null;
        draftAdoption.certificateIssueDate = null;
      }

      const historyItem = {
        timestamp: timestamp,
        actor: draftAdoption.donorName || 'Citizen Donor',
        role: (draftAdoption.channel || '').includes('Assisted') || (draftAdoption.channel || '').includes('Office') ? 'Zoo Admin Assisted' : 'Citizen Donor',
        action: eligible ? 'Adoption Application & Contribution Paid' : 'Adoption Initiated (Payment Pending)',
        remarks: eligible
          ? `${draftAdoption.durationLabel || 'Adoption'} contribution of ₹${(draftAdoption.amount || 0).toLocaleString()} confirmed. Certificate ${draftAdoption.certificateNo} issued.`
          : `Contribution of ₹${(draftAdoption.amount || 0).toLocaleString()} pending payment confirmation. No certificate generated.`
      };
      draftAdoption.history = Array.isArray(draftAdoption.history) ? draftAdoption.history : [historyItem];

      adoptions.unshift(draftAdoption);
      setStorage(STORAGE_KEY_ADOPTIONS, adoptions);

      if (eligible) {
        this._upsertCertificateMetadata('adoption', draftAdoption);
      }

      // Notification for citizen
      if (eligible) {
        this.addNotification({
          recipientRole: 'citizen',
          title: 'Adoption Registered & Certificate Issued',
          message: `Thank you for adopting ${(draftAdoption.animalName || 'Wildlife').split('(')[0]}! Certificate ${draftAdoption.certificateNo} is ready for preview & download.`,
          type: 'success',
          link: 'dashboard.html?tab=tab-my-adoptions'
        });
      }

      // Notification for Zoo Admin
      this.addNotification({
        recipientRole: 'zoo-admin',
        title: 'New Adoption Recorded',
        message: `New adoption ${draftAdoption.adoptionId} for ${(draftAdoption.animalName || 'Wildlife').split('(')[0]} by ${draftAdoption.donorName}.`,
        type: 'warning',
        link: 'dashboard-zoo-admin.html?tab=tab-adoptions'
      });

      return draftAdoption;
    },
    updateAdoptionMessageStatus: function (adoptionId, status, remarks, modifiedMessage, actorName, actorRole) {
      const adoptions = this.getAdoptions();
      const index = adoptions.findIndex(a => a.adoptionId === adoptionId);
      if (index === -1) return false;

      const actor = actorName || 'Dr. T. Norbu';
      const role = actorRole || 'Zoo Admin';
      const timeStr = formatDateTime(new Date());

      adoptions[index].messageStatus = status;
      if (remarks) adoptions[index].adminRemarks = remarks;
      if (modifiedMessage !== undefined && modifiedMessage !== null) {
        adoptions[index].donorMessage = modifiedMessage;
      }

      if (!Array.isArray(adoptions[index].history)) {
        adoptions[index].history = [];
      }
      adoptions[index].history.push({
        timestamp: timeStr,
        actor: actor,
        role: role,
        action: `Donor Message ${status}`,
        remarks: remarks || `Donor message ${status.toLowerCase()} for display on the official public Sponsor Wall.`
      });

      setStorage(STORAGE_KEY_ADOPTIONS, adoptions);

      // Citizen notification
      this.addNotification({
        recipientRole: 'citizen',
        title: `Donor Message ${status}`,
        message: `Your donor recognition message for adoption ${adoptionId} has been ${status.toLowerCase()} by Zoo Administration.`,
        type: status === 'Approved' ? 'success' : 'warning',
        link: status === 'Approved' ? `dashboard.html?tab=tab-sponsor-wall&donor=${adoptionId}` : 'dashboard.html?tab=tab-my-adoptions'
      });

      return adoptions[index];
    },

    // Special Requests
    getSpecialRequests: function () {
      return getStorage(STORAGE_KEY_REQUESTS, INITIAL_REQUESTS);
    },
    getCitizenSpecialRequests: function () {
      return this.getSpecialRequests().filter(r => isCitizenOwnerRecord(r));
    },
    getRequestById: function (requestId) {
      if (!requestId) return null;
      const clean = requestId.trim().toUpperCase();
      const requests = this.getSpecialRequests();
      return requests.find(r => r.requestId.toUpperCase() === clean) || null;
    },
    createSpecialRequest: function (reqData) {
      const requests = this.getSpecialRequests();
      const nextNum = 100 + requests.length + 1;
      const nextId = 'SR-2026-' + nextNum;
      const todayStr = new Date().toISOString().split('T')[0];
      const timestamp = formatDateTime(new Date());

      const isCitizenPortal = !reqData.channel || reqData.channel === 'Citizen Portal';
      const resolvedOwnerId = reqData.ownerCitizenId || (isCitizenPortal ? ACTIVE_CITIZEN_ID :
        ((reqData.email || '').toLowerCase() === ACTIVE_CITIZEN_EMAIL ? ACTIVE_CITIZEN_ID : 'CIT-ASSIST-SR-' + nextNum));

      const newReq = Object.assign({
        requestId: nextId,
        ownerCitizenId: resolvedOwnerId,
        requestDate: todayStr,
        status: 'Under Review',
        paymentStatus: 'Paid',
        paymentMode: reqData.paymentMode || 'Online / e-Payment',
        txnId: reqData.txnId || ('TXN-SR-' + Math.floor(10000 + Math.random() * 90000)),
        donorMessage: reqData.donorMessage || reqData.justification || '',
        messageStatus: 'Pending Approval',
        wallConsent: reqData.wallConsent !== false,
        adminRemarks: 'Application received and submitted to Zoo Administration for review.',
        certificateNo: null,
        certificateIssueDate: null,
        channel: 'Citizen Portal'
      }, reqData);

      const eligible = isRecordPaidOrConfirmed(newReq);
      if (eligible) {
        const existingCertSet = this._collectAllCertNumbers();
        newReq.certificateNo = generateNextUniqueCertNo('special_request', newReq.requestDate, existingCertSet);
        newReq.certificateIssueDate = newReq.requestDate;
      } else {
        newReq.certificateNo = null;
        newReq.certificateIssueDate = null;
      }

      const historyItem = {
        timestamp: timestamp,
        actor: newReq.applicantName || 'Citizen Applicant',
        role: (newReq.channel || '').includes('Assisted') || (newReq.channel || '').includes('Office') ? 'Zoo Admin Assisted' : 'Citizen Applicant',
        action: eligible ? 'Special Request Submitted & Paid' : 'Special Request Payment Pending',
        remarks: eligible
          ? `${newReq.requestTypeLabel || 'Request'} submitted for ${newReq.animalTarget || newReq.proposedName}. Contribution ₹${(newReq.donationAmount || 0).toLocaleString()} confirmed. Certificate ${newReq.certificateNo} issued.`
          : `Payment pending/unconfirmed. Certificate not yet generated.`
      };
      newReq.history = Array.isArray(newReq.history) ? newReq.history : [historyItem];

      requests.unshift(newReq);
      setStorage(STORAGE_KEY_REQUESTS, requests);

      if (eligible) {
        this._upsertCertificateMetadata('special_request', newReq);
        this.addNotification({
          recipientRole: 'citizen',
          title: 'Special Request Certificate Issued',
          message: `Contribution confirmed for ${newReq.requestId} (${newReq.requestTypeLabel}). Certificate ${newReq.certificateNo} is ready for preview & download.`,
          type: 'success',
          link: 'dashboard.html?tab=tab-my-requests'
        });
      }

      // Notify Zoo Admin
      this.addNotification({
        recipientRole: 'zoo-admin',
        title: 'New Special Request Received',
        message: `New special request ${newReq.requestId} (${newReq.requestTypeLabel}) received from ${newReq.applicantName}. Review donor message for Sponsor Wall.`,
        type: 'warning',
        link: 'dashboard-zoo-admin.html?tab=tab-special-requests'
      });

      return newReq;
    },
    updateSpecialRequestMessageStatus: function (requestId, status, remarks, modifiedMessage, actorName, actorRole) {
      const requests = this.getSpecialRequests();
      const index = requests.findIndex(r => r.requestId === requestId);
      if (index === -1) return false;

      const actor = actorName || 'Dr. T. Norbu';
      const role = actorRole || 'Zoo Admin';
      const timeStr = formatDateTime(new Date());

      requests[index].messageStatus = status;
      if (remarks) requests[index].adminRemarks = remarks;
      if (modifiedMessage !== undefined && modifiedMessage !== null) {
        requests[index].donorMessage = modifiedMessage;
      }

      if (!Array.isArray(requests[index].history)) {
        requests[index].history = [];
      }
      requests[index].history.push({
        timestamp: timeStr,
        actor: actor,
        role: role,
        action: `Donor Message ${status}`,
        remarks: remarks || `Special request donor message ${status.toLowerCase()} for display on the official public Sponsor Wall.`
      });

      setStorage(STORAGE_KEY_REQUESTS, requests);

      // Citizen notification
      this.addNotification({
        recipientRole: 'citizen',
        title: 'Special Request Message Moderated',
        message: `Your special request message for ${requestId} (${requests[index].requestTypeLabel}) was ${status.toLowerCase()} by Zoo Admin.`,
        type: status === 'Approved' ? 'success' : 'info',
        link: 'dashboard.html?tab=tab-my-requests'
      });

      return requests[index];
    },
    updateSpecialRequestWorkflow: function (requestId, newStatus, remarks, actorName, actorRole) {
      const requests = this.getSpecialRequests();
      const index = requests.findIndex(r => r.requestId === requestId);
      if (index === -1) return false;

      const actor = actorName || 'Dr. T. Norbu';
      const role = actorRole || 'Zoo Admin';
      const timeStr = formatDateTime(new Date());

      requests[index].status = newStatus;
      if (remarks) requests[index].adminRemarks = remarks;

      if (!Array.isArray(requests[index].history)) {
        requests[index].history = [];
      }
      requests[index].history.push({
        timestamp: timeStr,
        actor: actor,
        role: role,
        action: `Status Changed: ${newStatus}`,
        remarks: remarks || `Administrative workflow status transitioned to ${newStatus}.`
      });

      setStorage(STORAGE_KEY_REQUESTS, requests);

      // Citizen notification
      this.addNotification({
        recipientRole: 'citizen',
        title: 'Special Request Status Updated',
        message: `Your special request ${requestId} has been marked as "${newStatus}". Remarks: ${remarks || 'None'}`,
        type: newStatus === 'Approved' ? 'success' : (newStatus === 'Rejected' ? 'danger' : 'info'),
        link: 'dashboard.html?tab=tab-my-requests'
      });

      return requests[index];
    },

    // Daily Expenses
    getExpenses: function () {
      return getStorage(STORAGE_KEY_EXPENSES, INITIAL_EXPENSES);
    },
    addExpense: function (expenseData) {
      const expenses = this.getExpenses();
      const nextId = 'EXP-2026-' + (500 + expenses.length + 1);
      const newExp = Object.assign({
        expenseId: nextId,
        expenseDate: new Date().toISOString().split('T')[0]
      }, expenseData);
      expenses.unshift(newExp);
      setStorage(STORAGE_KEY_EXPENSES, expenses);
      return newExp;
    },

    // In-App Notifications
    getNotifications: function (role) {
      const notifs = getStorage(STORAGE_KEY_NOTIFICATIONS, INITIAL_NOTIFICATIONS);
      if (!role || role === 'all') return notifs;
      return notifs.filter(n => n.recipientRole === role || n.recipientRole === 'all');
    },
    addNotification: function (notifData) {
      const notifs = getStorage(STORAGE_KEY_NOTIFICATIONS, INITIAL_NOTIFICATIONS);
      const nextId = 'NOTIF-' + Math.floor(100 + Math.random() * 900);
      const newNotif = Object.assign({
        id: nextId,
        timestamp: formatDateTime(new Date()),
        isRead: false,
        type: 'info'
      }, notifData);
      notifs.unshift(newNotif);
      setStorage(STORAGE_KEY_NOTIFICATIONS, notifs);
      return newNotif;
    },
    markNotificationRead: function (notifId) {
      const notifs = getStorage(STORAGE_KEY_NOTIFICATIONS, INITIAL_NOTIFICATIONS);
      const target = notifs.find(n => n.id === notifId);
      if (target) {
        target.isRead = true;
        setStorage(STORAGE_KEY_NOTIFICATIONS, notifs);
      }
      return true;
    },
    markAllNotificationsRead: function (role) {
      const notifs = getStorage(STORAGE_KEY_NOTIFICATIONS, INITIAL_NOTIFICATIONS);
      notifs.forEach(n => {
        if (!role || n.recipientRole === role || n.recipientRole === 'all') {
          n.isRead = true;
        }
      });
      setStorage(STORAGE_KEY_NOTIFICATIONS, notifs);
      return true;
    },

    // Service-wide Workflow Audit Stream (for Super Admin & Dept Admin)
    getWorkflowAuditLog: function () {
      const stream = [];

      // Tickets history
      this.getTickets().forEach(t => {
        if (Array.isArray(t.history)) {
          t.history.forEach(h => {
            stream.push({
              recordId: t.ticketNo,
              recordType: 'Ticket Booking',
              badgeClass: 'badge bg-primary-subtle text-primary border',
              timestamp: h.timestamp,
              actor: h.actor,
              role: h.role,
              action: h.action,
              remarks: h.remarks,
              status: t.status
            });
          });
        }
      });

      // Adoptions history
      this.getAdoptions().forEach(a => {
        if (Array.isArray(a.history)) {
          a.history.forEach(h => {
            stream.push({
              recordId: a.adoptionId,
              recordType: 'Wildlife Adoption',
              badgeClass: 'badge bg-success-subtle text-success border',
              timestamp: h.timestamp,
              actor: h.actor,
              role: h.role,
              action: h.action,
              remarks: h.remarks,
              status: a.messageStatus
            });
          });
        }
      });

      // Special requests history
      this.getSpecialRequests().forEach(r => {
        if (Array.isArray(r.history)) {
          r.history.forEach(h => {
            stream.push({
              recordId: r.requestId,
              recordType: 'Special Request',
              badgeClass: 'badge bg-warning-subtle text-warning border',
              timestamp: h.timestamp,
              actor: h.actor,
              role: h.role,
              action: h.action,
              remarks: h.remarks,
              status: r.status
            });
          });
        }
      });

      // Sort descending by timestamp
      stream.sort((a, b) => (b.timestamp || '').localeCompare(a.timestamp || ''));
      return stream;
    },

    // CMS & Masters
    getCMS: function () {
      return getStorage(STORAGE_KEY_CMS, INITIAL_CMS);
    },
    updateCMS: function (cmsData) {
      setStorage(STORAGE_KEY_CMS, cmsData);
    },

    // Ticket Rates Master
    getTicketRates: function () {
      return getStorage(STORAGE_KEY_TICKET_RATES, INITIAL_TICKET_RATES);
    },
    updateTicketRates: function (rates) {
      setStorage(STORAGE_KEY_TICKET_RATES, rates);
    },

    // Parking Rates Master
    getParkingRates: function () {
      return getStorage(STORAGE_KEY_PARKING_RATES, INITIAL_PARKING_RATES);
    },
    updateParkingRates: function (rates) {
      setStorage(STORAGE_KEY_PARKING_RATES, rates);
    },

    // Adoption Masters
    getAdoptionMasters: function () {
      return getStorage(STORAGE_KEY_ADOPTION_MASTERS, INITIAL_ADOPTION_MASTERS);
    },
    updateAdoptionMasters: function (masters) {
      setStorage(STORAGE_KEY_ADOPTION_MASTERS, masters);
    },
    getAdoptionTiersForAnimal: function (animalId) {
      const masters = this.getAdoptionMasters();
      const animal = (masters.animals || []).find(a => a.id === animalId);
      return animal ? (animal.durations || []) : [];
    },

    // Special Request Masters
    getSpecialRequestMasters: function () {
      return getStorage(STORAGE_KEY_SPECIAL_REQ_MASTERS, INITIAL_SPECIAL_REQ_MASTERS);
    },
    updateSpecialRequestMasters: function (masters) {
      setStorage(STORAGE_KEY_SPECIAL_REQ_MASTERS, masters);
    },
    getTargetsForRequestType: function (typeId) {
      const masters = this.getSpecialRequestMasters();
      const req = (masters || []).find(r => r.id === typeId);
      return req ? (req.targets || []) : [];
    },

    // Role state
    getActiveRole: function () {
      return localStorage.getItem(STORAGE_KEY_ROLE) || 'citizen';
    },
    setActiveRole: function (roleId) {
      localStorage.setItem(STORAGE_KEY_ROLE, roleId);
    },

    // =========================================================================
    // STAGE 05: CERTIFICATE GENERATION, NUMBERING & METADATA PERSISTENCE
    // =========================================================================
    getCertificateConfig: function () {
      return CERTIFICATE_CONFIG;
    },
    getAnimalIdentification: function (animalId) {
      return ANIMAL_IDENTIFICATION_MAP[animalId] || null;
    },
    isEligibleForCertificate: function (type, record) {
      return isRecordPaidOrConfirmed(record);
    },
    isCitizenOwner: function (record) {
      return isCitizenOwnerRecord(record);
    },
    getActiveCitizenProfile: function () {
      return {
        citizenId: ACTIVE_CITIZEN_ID,
        name: ACTIVE_CITIZEN_NAME,
        email: ACTIVE_CITIZEN_EMAIL
      };
    },
    _collectAllCertNumbers: function () {
      const set = new Set();
      this.getAdoptions().forEach(a => { if (a.certificateNo) set.add(a.certificateNo); });
      this.getSpecialRequests().forEach(r => { if (r.certificateNo) set.add(r.certificateNo); });
      getStorage(STORAGE_KEY_CERTIFICATES, []).forEach(m => { if (m.certificateNumber) set.add(m.certificateNumber); });
      return set;
    },
    _upsertCertificateMetadata: function (type, record) {
      if (!record || !isRecordPaidOrConfirmed(record) || !record.certificateNo) return null;
      const appId = type === 'special_request' ? record.requestId : record.adoptionId;
      const certs = getStorage(STORAGE_KEY_CERTIFICATES, []);
      const existingIdx = certs.findIndex(c => c.applicationId === appId && c.recordKind === type);
      if (existingIdx !== -1) {
        // Preserve original documentId, certificateNumber, issueDate, createdDate
        return certs[existingIdx];
      }
      const meta = buildMetadataFromRecord(type, record, certs.length + 1);
      certs.unshift(meta);
      setStorage(STORAGE_KEY_CERTIFICATES, certs);
      return meta;
    },
    getCertificates: function () {
      this.syncCertificates();
      return getStorage(STORAGE_KEY_CERTIFICATES, []);
    },
    getCertificateByApplication: function (type, appId) {
      if (!appId) return null;
      const cleanId = appId.trim().toUpperCase();
      const record = type === 'special_request' ? this.getRequestById(cleanId) : this.getAdoptionById(cleanId);
      if (!record) return null;

      if (!isRecordPaidOrConfirmed(record)) {
        return {
          eligible: false,
          documentStatus: 'Not Generated',
          applicationId: type === 'special_request' ? record.requestId : record.adoptionId,
          applicationType: type === 'special_request' ? 'Special Request' : 'Animal Adoption',
          certificateNumber: null,
          reason: `Certificate unavailable: payment/collection status is "${record.paymentStatus || record.status || 'Pending'}".`
        };
      }

      // Idempotent lookup or single-time assignment
      const certs = getStorage(STORAGE_KEY_CERTIFICATES, []);
      const found = certs.find(c => c.applicationId.toUpperCase() === cleanId && c.recordKind === type);
      if (found && record.certificateNo === found.certificateNumber) {
        return Object.assign({ eligible: true }, found);
      }

      // Ensure certificate number is assigned & persisted against original record
      if (!record.certificateNo || !isValidCertNumberFormat(record.certificateNo, type)) {
        const certSet = this._collectAllCertNumbers();
        const dateStr = type === 'special_request' ? record.requestDate : record.applicationDate;
        record.certificateNo = generateNextUniqueCertNo(type, dateStr, certSet);
        record.certificateIssueDate = record.certificateIssueDate || dateStr || new Date().toISOString().split('T')[0];

        if (type === 'special_request') {
          const allReq = this.getSpecialRequests();
          const idx = allReq.findIndex(r => r.requestId.toUpperCase() === cleanId);
          if (idx !== -1) {
            allReq[idx].certificateNo = record.certificateNo;
            allReq[idx].certificateIssueDate = record.certificateIssueDate;
            setStorage(STORAGE_KEY_REQUESTS, allReq);
          }
        } else {
          const allAdo = this.getAdoptions();
          const idx = allAdo.findIndex(a => a.adoptionId.toUpperCase() === cleanId);
          if (idx !== -1) {
            allAdo[idx].certificateNo = record.certificateNo;
            allAdo[idx].certificateIssueDate = record.certificateIssueDate;
            setStorage(STORAGE_KEY_ADOPTIONS, allAdo);
          }
        }
      }

      const meta = this._upsertCertificateMetadata(type, record);
      return meta ? Object.assign({ eligible: true }, meta) : null;
    },
    syncCertificates: function () {
      const adoptions = this.getAdoptions();
      const requests = this.getSpecialRequests();
      let adoptionsDirty = false;
      let requestsDirty = false;

      // Ensure Stage 05 demo records exist & legacy seed records have ownerCitizenId / animalIdNo
      if (!localStorage.getItem(STORAGE_KEY_STAGE05_MIGRATED)) {
        INITIAL_ADOPTIONS.forEach(seed => {
          const match = adoptions.find(a => a.adoptionId === seed.adoptionId);
          if (!match) {
            adoptions.push(Object.assign({}, seed));
            adoptionsDirty = true;
          } else {
            if (!match.ownerCitizenId) { match.ownerCitizenId = seed.ownerCitizenId; adoptionsDirty = true; }
            if (!match.animalIdNo && seed.animalIdNo) { match.animalIdNo = seed.animalIdNo; adoptionsDirty = true; }
            if (!match.txnId && seed.txnId) { match.txnId = seed.txnId; adoptionsDirty = true; }
            if (isRecordPaidOrConfirmed(match) && (!match.certificateNo || !isValidCertNumberFormat(match.certificateNo, 'adoption'))) {
              match.certificateNo = seed.certificateNo;
              match.certificateIssueDate = seed.certificateIssueDate || match.applicationDate;
              adoptionsDirty = true;
            }
          }
        });

        INITIAL_REQUESTS.forEach(seed => {
          const match = requests.find(r => r.requestId === seed.requestId);
          if (!match) {
            requests.push(Object.assign({}, seed));
            requestsDirty = true;
          } else {
            if (!match.ownerCitizenId) { match.ownerCitizenId = seed.ownerCitizenId; requestsDirty = true; }
            if (seed.targetAnimalId !== undefined && match.targetAnimalId === undefined) { match.targetAnimalId = seed.targetAnimalId; requestsDirty = true; }
            if (!match.txnId && seed.txnId) { match.txnId = seed.txnId; requestsDirty = true; }
            if (isRecordPaidOrConfirmed(match) && (!match.certificateNo || !isValidCertNumberFormat(match.certificateNo, 'special_request'))) {
              match.certificateNo = seed.certificateNo;
              match.certificateIssueDate = seed.certificateIssueDate || match.requestDate;
              requestsDirty = true;
            }
          }
        });
        localStorage.setItem(STORAGE_KEY_STAGE05_MIGRATED, '1');
      }

      const certSet = new Set();
      adoptions.forEach(a => { if (a.certificateNo && isValidCertNumberFormat(a.certificateNo, 'adoption')) certSet.add(a.certificateNo); });
      requests.forEach(r => { if (r.certificateNo && isValidCertNumberFormat(r.certificateNo, 'special_request')) certSet.add(r.certificateNo); });

      const certs = getStorage(STORAGE_KEY_CERTIFICATES, []);
      let certsDirty = false;

      // Sync adoptions
      adoptions.forEach(a => {
        if (isRecordPaidOrConfirmed(a)) {
          if (!a.certificateNo || !isValidCertNumberFormat(a.certificateNo, 'adoption')) {
            a.certificateNo = generateNextUniqueCertNo('adoption', a.applicationDate, certSet);
            a.certificateIssueDate = a.certificateIssueDate || a.applicationDate;
            adoptionsDirty = true;
          }
          if (!a.animalIdNo && ANIMAL_IDENTIFICATION_MAP[a.animalId]) {
            a.animalIdNo = ANIMAL_IDENTIFICATION_MAP[a.animalId].animalIdNo;
            adoptionsDirty = true;
          }
          if (!certs.some(c => c.applicationId === a.adoptionId && c.recordKind === 'adoption')) {
            certs.push(buildMetadataFromRecord('adoption', a, certs.length + 1));
            certsDirty = true;
          }
        } else if (a.certificateNo) {
          a.certificateNo = null;
          a.certificateIssueDate = null;
          adoptionsDirty = true;
        }
      });

      // Sync special requests
      requests.forEach(r => {
        if (isRecordPaidOrConfirmed(r)) {
          if (!r.certificateNo || !isValidCertNumberFormat(r.certificateNo, 'special_request')) {
            r.certificateNo = generateNextUniqueCertNo('special_request', r.requestDate, certSet);
            r.certificateIssueDate = r.certificateIssueDate || r.requestDate;
            requestsDirty = true;
          }
          if (!certs.some(c => c.applicationId === r.requestId && c.recordKind === 'special_request')) {
            certs.push(buildMetadataFromRecord('special_request', r, certs.length + 1));
            certsDirty = true;
          }
        } else if (r.certificateNo) {
          r.certificateNo = null;
          r.certificateIssueDate = null;
          requestsDirty = true;
        }
      });

      if (adoptionsDirty) setStorage(STORAGE_KEY_ADOPTIONS, adoptions);
      if (requestsDirty) setStorage(STORAGE_KEY_REQUESTS, requests);
      if (certsDirty) setStorage(STORAGE_KEY_CERTIFICATES, certs);
    },

    // Reset to defaults
    resetAll: function () {
      localStorage.removeItem(STORAGE_KEY_TICKETS);
      localStorage.removeItem(STORAGE_KEY_ADOPTIONS);
      localStorage.removeItem(STORAGE_KEY_REQUESTS);
      localStorage.removeItem(STORAGE_KEY_EXPENSES);
      localStorage.removeItem(STORAGE_KEY_CMS);
      localStorage.removeItem(STORAGE_KEY_NOTIFICATIONS);
      localStorage.removeItem(STORAGE_KEY_CERTIFICATES);
      localStorage.removeItem(STORAGE_KEY_STAGE05_MIGRATED);
      console.log('My Child from Wild state reset to factory defaults.');
    }
  };

  // Run idempotent Stage 05 certificate synchronization on load
  try {
    WildlifeData.syncCertificates();
  } catch (e) {
    console.warn('Certificate sync skipped:', e);
  }

  // Expose to window
  window.WildlifeData = WildlifeData;
})();
