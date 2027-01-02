// 생성 파일: input/duty-calc/index.html 의 계산 엔진 그대로. 직접 수정 금지.
'use strict';

    var EPS = 1e-7;

    function toNum(v) {
      if (typeof v === 'number') return isFinite(v) ? v : 0;
      var s = String(v == null ? '' : v).replace(/[,\s₩¥€£$]/g, '');
      var n = parseFloat(s);
      return isFinite(n) ? n : 0;
    }

    // 10원 미만 절사 — 국고금 관리법 제47조 · 관세청 expcXamtCalculation.js 와 동일 (floor(x/10)*10)
    function floor10(x) {
      return Math.floor((x + 1e-7) / 10) * 10;
    }

    /**
     * @param {object} inp {currency, mode, price, volumeMl, bottles, existingMl, existingUsd, krPrice, krVolumeMl, fxRate, fxUsd, spirit}
     * @param {object} rules tax-rules.json
     * @param {object} rates rates.json
     */
    function calc(inp, rules, rates) {
      inp = inp || {};
      var ccy = inp.currency && rates.currencies[inp.currency] ? inp.currency : 'JPY';
      var cur = rates.currencies[ccy];
      var fxRate = toNum(inp.fxRate) > 0 ? toNum(inp.fxRate) : cur.krw_per_unit;
      var fxUsdRaw = toNum(inp.fxUsd) > 0 ? toNum(inp.fxUsd) : rates.usd_krw;
      var usdKrw = ccy === 'USD' ? fxRate : fxUsdRaw;
      var krwPerUnit = ccy === 'USD' ? usdKrw : fxRate;

      var price = Math.max(0, toNum(inp.price));
      var volumeMl = Math.max(0, toNum(inp.volumeMl));
      var bottles = Math.max(0, Math.floor(toNum(inp.bottles)));
      var existingMl = Math.max(0, toNum(inp.existingMl));
      var existingUsd = Math.max(0, toNum(inp.existingUsd));
      var krPrice = Math.max(0, toNum(inp.krPrice));
      var krVolumeMl = toNum(inp.krVolumeMl) > 0 ? toNum(inp.krVolumeMl) : volumeMl;

      var limV = rules.allowance.volume_ml;
      var limU = rules.allowance.value_usd;

      var priceKrw = price * krwPerUnit;
      var priceUsd = price * krwPerUnit / usdKrw;
      var purchaseMl = volumeMl * bottles;
      var purchaseUsd = priceUsd * bottles;
      var purchaseKrw = priceKrw * bottles;
      var totalMl = existingMl + purchaseMl;
      var totalUsd = existingUsd + purchaseUsd;

      var overVolume = totalMl > limV + EPS;
      var overValue = totalUsd > limU + EPS;
      var within = !overVolume && !overValue;

      var remMl = Math.max(0, limV - existingMl);
      var remUsd = Math.max(0, limU - existingUsd);
      var exemptBottles = 0;
      if (bottles > 0) {
        var byVol = volumeMl > 0 ? Math.floor((remMl + EPS) / volumeMl) : bottles;
        var byUsd = priceUsd > 0 ? Math.floor((remUsd + EPS) / priceUsd) : bottles;
        exemptBottles = Math.max(0, Math.min(bottles, byVol, byUsd));
      }
      var taxedBottles = bottles - exemptBottles;
      var taxedKrwRaw = priceKrw * taxedBottles;
      var taxedUsd = priceUsd * taxedBottles;
      var exemptUsd = priceUsd * exemptBottles;
      var assessable = Math.round(taxedKrwRaw);

      // 세율 클래스: rules.spirit_classes[ rules.spirit_to_class[spirit] ]
      var spirit = inp.spirit || 'whisky';
      var spiritMap = rules.spirit_to_class || {};
      var classes = rules.spirit_classes || {};
      var clsId = spiritMap[spirit] || null;
      var wr = clsId && classes[clsId] ? classes[clsId] : null;
      var taxUnconfirmed = (spirit === 'unconfirmed') || !wr;
      var dutyRate = wr ? wr.customs_duty_rate : null;
      if (!wr) {
        // legacy rules (whisky-only) fallback
        wr = rules.whisky || { customs_duty_rate: 0.2, liquor_tax_rate: 0.72, education_tax_rate: 0.3, vat_rate: 0.1 };
        clsId = clsId || 'whisky';
      }

      var vd = rules.voluntary_declaration || { discount_rate: 0.3, cap_krw: 200000 };
      var dutyGross = 0, duty = 0, discount = 0, discountCapped = false;
      var liquorTax = 0, educationTax = 0, vat = 0, totalAfter = 0;
      var liquorTaxBefore = 0, educationTaxBefore = 0, vatBefore = 0, totalBefore = 0;

      if (assessable > 0 && taxedBottles > 0 && !taxUnconfirmed) {
        var dRate = wr.customs_duty_rate, lRate = wr.liquor_tax_rate, eRate = wr.education_tax_rate, vRate = wr.vat_rate;
        // 감면 전 세액
        dutyGross = floor10(assessable * dRate);
        liquorTaxBefore = floor10((assessable + dutyGross) * lRate);
        educationTaxBefore = floor10(liquorTaxBefore * eRate);
        vatBefore = floor10((assessable + dutyGross + liquorTaxBefore + educationTaxBefore) * vRate);
        totalBefore = dutyGross + liquorTaxBefore + educationTaxBefore + vatBefore;

        // 자진신고 감면 — 관세청 expcXamtCalculation.js(fn_trifRdexPrcs → fn_cmdtXamtClcl)와 같은 순서:
        // 감면액 = min(감면 전 관세 × 30%, 20만 원) → 감면 후 관세(10원 절사) → 주세·교육세·부가세 재계산
        var discountRaw = dutyGross * vd.discount_rate;
        discountCapped = discountRaw > vd.cap_krw + EPS;
        discount = Math.min(discountRaw, vd.cap_krw);
        discount = Math.round(discount * 100) / 100;
        duty = floor10(assessable * dRate - discount);
        liquorTax = floor10((assessable + duty) * lRate);
        educationTax = floor10(liquorTax * eRate);
        vat = floor10((assessable + duty + liquorTax + educationTax) * vRate);
        totalAfter = duty + liquorTax + educationTax + vat;
      }

      var landedTotalKrw = purchaseKrw + totalAfter;
      var landedPerBottle = bottles > 0 ? landedTotalKrw / bottles : 0;
      var effectiveTaxRate = purchaseKrw > 0 ? totalAfter / purchaseKrw : 0;

      var unit = null;
      // 세율 확인 필요(unconfirmed) 상태에서는 세액을 모르므로 100ml 가격 비교도 막는다
      if (!taxUnconfirmed && krPrice > 0 && volumeMl > 0 && bottles > 0 && krVolumeMl > 0) {
        var foreignPaid100 = priceKrw / (volumeMl / 100);
        var foreignLanded100 = landedPerBottle / (volumeMl / 100);
        var korean100 = krPrice / (krVolumeMl / 100);
        var diff100 = korean100 - foreignLanded100;
        var krEquivBottle = korean100 * (volumeMl / 100);
        unit = {
          foreignPaid100: foreignPaid100,
          foreignLanded100: foreignLanded100,
          korean100: korean100,
          diff100: diff100,
          krVolumeMl: krVolumeMl,
          krEquivForBottle: krEquivBottle,
          diffBottle: krEquivBottle - landedPerBottle,
          foreignPaidPerBottle: priceKrw,
          foreignLandedPerBottle: landedPerBottle
        };
      }

      return {
        currency: ccy, mode: inp.mode || cur.default_mode,
        fxRate: krwPerUnit, fxUsd: usdKrw,
        price: price, priceKrw: priceKrw, priceUsd: priceUsd,
        volumeMl: volumeMl, bottles: bottles,
        existingMl: existingMl, existingUsd: existingUsd,
        purchaseMl: purchaseMl, purchaseUsd: purchaseUsd, purchaseKrw: purchaseKrw,
        totalMl: totalMl, totalUsd: totalUsd, totalKrw: purchaseKrw,
        limitMl: limV, limitUsd: limU,
        overVolume: overVolume, overValue: overValue, within: within,
        exemptBottles: exemptBottles, taxedBottles: taxedBottles,
        exemptUsd: exemptUsd, taxedUsd: taxedUsd, grossTaxableUsd: purchaseUsd,
        spirit: spirit, taxClass: clsId, taxUnconfirmed: taxUnconfirmed,
        dutyRate: dutyRate, classLabel: wr.label || '',
        assessable: assessable, dutyGross: dutyGross, discount: discount, discountCapped: discountCapped,
        duty: duty, liquorTax: liquorTax, educationTax: educationTax, vat: vat,
        liquorTaxBefore: liquorTaxBefore, educationTaxBefore: educationTaxBefore, vatBefore: vatBefore,
        totalBefore: totalBefore, totalAfter: totalAfter,
        landedTotalKrw: landedTotalKrw, landedPerBottle: landedPerBottle,
        effectiveTaxRate: effectiveTaxRate, unit: unit,
        hasPrice: price > 0 && bottles > 0 && volumeMl > 0,
        krPrice: krPrice, krVolumeMl: krVolumeMl
      };
    }
    