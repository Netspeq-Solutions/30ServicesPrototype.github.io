/**
 * STAGE 05: CERTIFICATE GENERATION & DOCUMENT SERVICE
 * Service: My Child from Wild
 * Department: Forest and Environment Department, Government of Sikkim
 * Location: Himalayan Zoological Park, Bulbuley, Gangtok, Sikkim
 *
 * Follows the Sikkim G2C DocumentService pattern (Tourism Permission reference)
 * for preview, download (PDF), print, eligibility validation, access control,
 * animal-specific visual mapping, and metadata persistence.
 */

(function (window) {
  'use strict';

  const ANIMAL_VISUAL_CATALOG = {
    'red-panda': {
      id: 'red-panda',
      commonName: 'Red Panda',
      species: 'Ailurus fulgens',
      badge: 'State Animal of Sikkim',
      animalIdNo: 'HZP-RP-01',
      image: 'assets/images/red-panda-tree.jpg',
      caption: 'Red Panda (Ailurus fulgens) — State Animal of Sikkim'
    },
    'snow-leopard': {
      id: 'snow-leopard',
      commonName: 'Snow Leopard',
      species: 'Panthera uncia',
      badge: 'Ghost of the Mountains',
      animalIdNo: 'HZP-SL-02',
      image: 'assets/images/snow-leopard.jpg',
      caption: 'Snow Leopard (Panthera uncia) — High-Altitude Alpine Fauna'
    },
    'black-bear': {
      id: 'black-bear',
      commonName: 'Himalayan Black Bear',
      species: 'Ursus thibetanus',
      badge: 'High-Altitude Marvel',
      animalIdNo: 'HZP-HB-03',
      image: 'assets/images/himalayan-bear.jpg',
      caption: 'Himalayan Black Bear (Ursus thibetanus) — Temperate Forest Native'
    },
    'tibetan-wolf': {
      id: 'tibetan-wolf',
      commonName: 'Tibetan Wolf',
      species: 'Canis lupus chanco',
      badge: 'Endangered Predator',
      animalIdNo: 'HZP-TW-04',
      image: 'assets/images/tibetan-wolf.jpg',
      caption: 'Tibetan Wolf (Canis lupus chanco) — Eastern Himalayan Ridge'
    },
    'blue-sheep': {
      id: 'blue-sheep',
      commonName: 'Bharal / Blue Sheep',
      species: 'Pseudois nayaur',
      badge: 'Cliff Dweller',
      animalIdNo: 'HZP-BS-05',
      image: 'assets/images/blue-sheep.jpg',
      caption: 'Bharal / Blue Sheep (Pseudois nayaur) — Alpine Cliff Dweller'
    },
    'blood-pheasant': {
      id: 'blood-pheasant',
      commonName: 'Blood Pheasant',
      species: 'Ithaginis cruentus',
      badge: 'State Bird of Sikkim',
      animalIdNo: 'HZP-BP-06',
      image: 'assets/images/blood-pheasant.jpg',
      caption: 'Blood Pheasant (Ithaginis cruentus) — State Bird of Sikkim'
    }
  };

  function inferAnimalKeyFromText(text) {
    const t = String(text || '').toLowerCase();
    if (!t) return null;
    if (t.includes('red panda') || t.includes('ailurus') || t.includes('panda')) return 'red-panda';
    if (t.includes('snow leopard') || t.includes('snow cub') || t.includes('panthera uncia')) return 'snow-leopard';
    if (t.includes('black bear') || t.includes('himalayan bear') || t.includes('ursus')) return 'black-bear';
    if (t.includes('tibetan wolf') || t.includes('canis lupus') || t.includes('wolf')) return 'tibetan-wolf';
    if (t.includes('blue sheep') || t.includes('bharal') || t.includes('pseudois')) return 'blue-sheep';
    if (t.includes('blood pheasant') || t.includes('ithaginis') || t.includes('pheasant')) return 'blood-pheasant';
    return null;
  }

  function parseAnimalNameAndSpecies(fullName, animalId) {
    const catalog = ANIMAL_VISUAL_CATALOG[animalId];
    if (catalog) {
      return {
        commonName: catalog.commonName,
        species: catalog.species,
        animalIdNo: catalog.animalIdNo,
        badge: catalog.badge
      };
    }
    const raw = String(fullName || '').trim();
    const match = raw.match(/^(.+?)\s*\((.+?)\)$/);
    if (match) {
      return { commonName: match[1].trim(), species: match[2].trim(), animalIdNo: null, badge: '' };
    }
    return { commonName: raw || 'Wildlife Specimen', species: '', animalIdNo: null, badge: '' };
  }

  const WildlifeCertService = {
    /**
     * Resolve exact visual asset for Animal Adoption Certificate.
     * Priority: Selected animal's approved local image. Never displays Red Panda for another species.
     */
    resolveAdoptionVisual: function (record) {
      const key = (record && record.animalId && ANIMAL_VISUAL_CATALOG[record.animalId])
        ? record.animalId
        : inferAnimalKeyFromText(record && record.animalName);

      if (key && ANIMAL_VISUAL_CATALOG[key]) {
        return Object.assign({ isRedPandaIdentity: key === 'red-panda' }, ANIMAL_VISUAL_CATALOG[key]);
      }

      // Fallback only if species truly unknown
      return {
        id: 'red-panda',
        commonName: (record && record.animalName) || 'Himalayan Wildlife',
        species: '',
        badge: 'Himalayan Zoological Park',
        animalIdNo: (record && record.animalIdNo) || null,
        image: 'assets/images/red-panda-tree.jpg',
        caption: 'Himalayan Zoological Park, Bulbuley, Gangtok, Sikkim',
        isRedPandaIdentity: true
      };
    },

    /**
     * Resolve visual asset for Special Request Certificate.
     * Priority: If Special Request relates to a specific animal, use that animal's image;
     * for general / non-animal requests (Eco-Club Safari, Memorial Bench, Tree Plantation),
     * use the Red Panda as the iconic Himalayan Zoological Park conservation visual.
     */
    resolveSpecialRequestVisual: function (record) {
      const explicitKey = (record && record.targetAnimalId && ANIMAL_VISUAL_CATALOG[record.targetAnimalId])
        ? record.targetAnimalId
        : null;
      const inferredKey = explicitKey || inferAnimalKeyFromText(`${record && record.animalTarget || ''} ${record && record.proposedName || ''}`);

      if (inferredKey && ANIMAL_VISUAL_CATALOG[inferredKey]) {
        const asset = ANIMAL_VISUAL_CATALOG[inferredKey];
        return {
          hasAnimalTarget: true,
          animalKey: inferredKey,
          image: asset.image,
          caption: asset.caption,
          badge: asset.badge,
          isGeneralConservationVisual: false
        };
      }

      // Non-animal Special Request -> Red Panda as iconic HZP conservation identity
      return {
        hasAnimalTarget: false,
        animalKey: 'red-panda',
        image: 'assets/images/red-panda-tree.jpg',
        caption: 'Red Panda — Conservation Mascot, Himalayan Zoological Park, Sikkim',
        badge: 'Wildlife Conservation Initiative',
        isGeneralConservationVisual: true
      };
    },

    /**
     * Check if a given record is eligible for certificate generation (confirmed paid/collected)
     */
    isEligible: function (type, record) {
      if (!window.WildlifeData || !record) return false;
      return WildlifeData.isEligibleForCertificate(type, record);
    },

    /**
     * Enforce role-based access rules (Section 9.3, 10, 11)
     */
    canRoleAccess: function (type, record, role) {
      if (!record) return { allowed: false, reason: 'Application record was not found.' };
      const cleanRole = String(role || 'citizen').toLowerCase();

      if (cleanRole === 'citizen') {
        if (window.WildlifeData && !WildlifeData.isCitizenOwner(record)) {
          return {
            allowed: false,
            reason: 'Access Restricted: Citizens can view or download certificates only for their own applications.'
          };
        }
      }

      if (!this.isEligible(type, record)) {
        return {
          allowed: false,
          reason: `Certificate Not Available: Certificates are generated only after confirmed payment or authorised collection (Current payment status: ${record.paymentStatus || record.status || 'Pending'}).`
        };
      }

      return { allowed: true };
    },

    /**
     * Get complete normalized certificate view model + persisted metadata
     */
    getCertificatePackage: function (type, appId, role) {
      if (!window.WildlifeData) return null;
      const normalizedType = type === 'special_request' ? 'special_request' : 'adoption';
      const record = normalizedType === 'special_request'
        ? WildlifeData.getRequestById(appId)
        : WildlifeData.getAdoptionById(appId);

      if (!record) {
        return { error: true, code: 'NOT_FOUND', message: `Application record "${appId}" could not be found.` };
      }

      const access = this.canRoleAccess(normalizedType, record, role);
      if (!access.allowed) {
        return {
          error: true,
          code: 'RESTRICTED',
          message: access.reason,
          record: record,
          metadata: {
            documentStatus: 'Not Generated',
            eligible: false
          }
        };
      }

      const metadata = WildlifeData.getCertificateByApplication(normalizedType, appId);
      const config = WildlifeData.getCertificateConfig();

      if (normalizedType === 'adoption') {
        const parsed = parseAnimalNameAndSpecies(record.animalName, record.animalId);
        const visual = this.resolveAdoptionVisual(record);
        return {
          error: false,
          type: 'adoption',
          role: role || 'citizen',
          config: config,
          metadata: metadata,
          record: record,
          visual: visual,
          fields: {
            title: config.titles.adoption,
            recipientName: record.donorName,
            recipientType: record.donorType || 'Individual Citizen',
            animalName: parsed.commonName,
            animalSpecies: parsed.species,
            animalIdNo: record.animalIdNo || parsed.animalIdNo || null,
            adoptionDuration: record.durationLabel || 'Standard Guardianship Plan',
            contributionAmount: Number(record.amount) || 0,
            contributionDate: record.applicationDate || record.startDate || metadata.issueDate,
            certificateNumber: metadata.certificateNumber,
            applicationReference: record.adoptionId,
            issueDate: metadata.issueDate,
            paymentReference: metadata.paymentReference,
            channel: record.channel || 'Citizen Portal',
            department: config.programme.department,
            government: config.programme.government,
            location: config.programme.location
          }
        };
      } else {
        const visual = this.resolveSpecialRequestVisual(record);
        return {
          error: false,
          type: 'special_request',
          role: role || 'citizen',
          config: config,
          metadata: metadata,
          record: record,
          visual: visual,
          fields: {
            title: config.titles.special_request,
            recipientName: record.applicantName,
            requestType: record.requestTypeLabel || record.requestType,
            selectedTarget: record.animalTarget || null,
            proposedDetail: record.proposedName || null,
            hasAnimalTarget: visual.hasAnimalTarget,
            contributionAmount: Number(record.donationAmount) || 0,
            contributionDate: record.requestDate || metadata.issueDate,
            certificateNumber: metadata.certificateNumber,
            applicationReference: record.requestId,
            issueDate: metadata.issueDate,
            paymentReference: metadata.paymentReference,
            channel: record.channel || 'Citizen Portal',
            department: config.programme.department,
            government: config.programme.government,
            location: config.programme.location
          }
        };
      }
    },

    /**
     * Build standalone certificate URL
     */
    getCertificateUrl: function (type, appId, role) {
      const t = type === 'special_request' ? 'special_request' : 'adoption';
      const r = role || 'citizen';
      return `certificate.html?type=${encodeURIComponent(t)}&id=${encodeURIComponent(appId)}&role=${encodeURIComponent(r)}`;
    },

    /**
     * Open standalone certificate page in new tab
     */
    openCertificatePage: function (type, appId, role) {
      const url = this.getCertificateUrl(type, appId, role);
      window.open(url, '_blank');
    },

    /**
     * Ensure reusable Bootstrap preview modal exists in DOM (Tourism Permission pattern)
     */
    _ensurePreviewModal: function () {
      let modalEl = document.getElementById('modalWildlifeCertViewer');
      if (modalEl) return modalEl;

      const wrapper = document.createElement('div');
      wrapper.innerHTML = `
        <div class="modal fade" id="modalWildlifeCertViewer" tabindex="-1" aria-labelledby="wcvTitle" aria-hidden="true">
          <div class="modal-dialog modal-xl modal-dialog-centered" style="max-width: 1180px;">
            <div class="modal-content border-0 shadow-lg overflow-hidden">
              <div class="modal-header py-2.5 text-white" style="background: linear-gradient(135deg, #114b3f 0%, #0b332a 100%);">
                <div class="d-flex align-items-center gap-2 flex-wrap">
                  <i class="bi bi-award-fill text-warning fs-5"></i>
                  <h5 class="modal-title h6 fw-bold mb-0" id="wcvTitle">Digital Certificate Preview</h5>
                  <span class="badge bg-light text-dark font-monospace ms-1" id="wcvCertNoBadge"></span>
                  <span class="badge bg-warning text-dark d-none" id="wcvReadOnlyBadge">
                    <i class="bi bi-shield-lock me-1"></i>Read-Only Executive View
                  </span>
                </div>
                <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal" aria-label="Close"></button>
              </div>
              <div class="modal-body p-0 bg-secondary bg-opacity-10" style="height: 78vh; min-height: 520px;">
                <iframe id="wcvIframe" title="My Child from Wild Digital Certificate Preview" style="width: 100%; height: 100%; border: 0; background: #e2e8f0;"></iframe>
              </div>
              <div class="modal-footer py-2 bg-white border-top d-flex justify-content-between align-items-center flex-wrap gap-2">
                <div class="small text-muted" id="wcvMetaLine">
                  <i class="bi bi-shield-check text-success me-1"></i>My Child from Wild &bull; Forest and Environment Department, Government of Sikkim
                </div>
                <div class="d-flex align-items-center gap-2 flex-wrap">
                  <button type="button" class="btn btn-sm btn-outline-secondary d-inline-flex align-items-center gap-1" id="wcvOpenTabBtn">
                    <i class="bi bi-box-arrow-up-right"></i> Full View
                  </button>
                  <button type="button" class="btn btn-sm btn-outline-success d-inline-flex align-items-center gap-1 fw-semibold" id="wcvPrintBtn">
                    <i class="bi bi-printer"></i> Print Certificate
                  </button>
                  <button type="button" class="btn btn-sm btn-success d-inline-flex align-items-center gap-1 fw-semibold" id="wcvDownloadBtn">
                    <i class="bi bi-file-earmark-pdf-fill"></i> Download PDF
                  </button>
                  <button type="button" class="btn btn-sm btn-secondary" data-bs-dismiss="modal">Close</button>
                </div>
              </div>
            </div>
          </div>
        </div>
      `;
      document.body.appendChild(wrapper.firstElementChild);
      return document.getElementById('modalWildlifeCertViewer');
    },

    /**
     * Open embedded certificate preview modal from any dashboard or confirmation screen
     */
    openCertificateModal: function (type, appId, role) {
      const pkg = this.getCertificatePackage(type, appId, role);
      if (!pkg || pkg.error) {
        alert((pkg && pkg.message) || 'Certificate is currently unavailable for this application.');
        return;
      }

      const modalEl = this._ensurePreviewModal();
      const iframeEl = document.getElementById('wcvIframe');
      const titleEl = document.getElementById('wcvTitle');
      const badgeEl = document.getElementById('wcvCertNoBadge');
      const roBadge = document.getElementById('wcvReadOnlyBadge');
      const metaLine = document.getElementById('wcvMetaLine');
      const openTabBtn = document.getElementById('wcvOpenTabBtn');
      const printBtn = document.getElementById('wcvPrintBtn');
      const downloadBtn = document.getElementById('wcvDownloadBtn');

      const src = this.getCertificateUrl(type, appId, role) + '&embed=1';
      const fullSrc = this.getCertificateUrl(type, appId, role);

      if (titleEl) {
        titleEl.textContent = type === 'special_request'
          ? 'Certificate of Special Request Contribution'
          : 'Certificate of Adoption';
      }
      if (badgeEl) badgeEl.textContent = pkg.metadata.certificateNumber;
      if (roBadge) {
        if (String(role || '').toLowerCase() === 'dept-admin') {
          roBadge.classList.remove('d-none');
        } else {
          roBadge.classList.add('d-none');
        }
      }
      if (metaLine) {
        metaLine.innerHTML = `<i class="bi bi-patch-check-fill text-success me-1"></i>File: <code class="text-dark">${pkg.metadata.fileName}</code> &bull; Issued: <strong>${pkg.metadata.issueDate}</strong>`;
      }

      iframeEl.src = src;

      if (openTabBtn) {
        openTabBtn.onclick = () => window.open(fullSrc, '_blank');
      }
      if (printBtn) {
        printBtn.onclick = () => {
          try {
            if (iframeEl.contentWindow && iframeEl.contentWindow.triggerCertificatePrint) {
              iframeEl.contentWindow.triggerCertificatePrint();
            } else {
              iframeEl.contentWindow.print();
            }
          } catch (e) {
            window.open(fullSrc + '&autoPrint=1', '_blank');
          }
        };
      }
      if (downloadBtn) {
        downloadBtn.onclick = () => {
          try {
            if (iframeEl.contentWindow && iframeEl.contentWindow.triggerCertificateDownload) {
              iframeEl.contentWindow.triggerCertificateDownload();
            } else {
              iframeEl.contentWindow.print();
            }
          } catch (e) {
            window.open(fullSrc + '&autoDownload=1', '_blank');
          }
        };
      }

      const bsModal = bootstrap.Modal.getInstance(modalEl) || new bootstrap.Modal(modalEl);
      bsModal.show();
    }
  };

  window.WildlifeCertService = WildlifeCertService;
})(window);
