package com.mj9111.nonati;

import android.app.Activity;
import android.content.SharedPreferences;
import android.os.SystemClock;
import android.webkit.WebView;

import androidx.annotation.NonNull;

import com.android.billingclient.api.AcknowledgePurchaseParams;
import com.android.billingclient.api.BillingClient;
import com.android.billingclient.api.BillingClientStateListener;
import com.android.billingclient.api.BillingFlowParams;
import com.android.billingclient.api.BillingResult;
import com.android.billingclient.api.ConsumeParams;
import com.android.billingclient.api.PendingPurchasesParams;
import com.android.billingclient.api.ProductDetails;
import com.android.billingclient.api.Purchase;
import com.android.billingclient.api.QueryProductDetailsParams;
import com.android.billingclient.api.QueryPurchasesParams;
import com.google.android.gms.ads.AdError;
import com.google.android.gms.ads.AdRequest;
import com.google.android.gms.ads.FullScreenContentCallback;
import com.google.android.gms.ads.LoadAdError;
import com.google.android.gms.ads.MobileAds;
import com.google.android.gms.ads.interstitial.InterstitialAd;
import com.google.android.gms.ads.interstitial.InterstitialAdLoadCallback;
import com.google.android.gms.ads.rewarded.RewardedAd;
import com.google.android.gms.ads.rewarded.RewardedAdLoadCallback;
import com.google.android.ump.ConsentInformation;
import com.google.android.ump.ConsentRequestParameters;
import com.google.android.ump.UserMessagingPlatform;

import org.json.JSONObject;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.atomic.AtomicBoolean;

/**
 * AdMob (rewarded + interstitial, with Google's consent form) and Google Play Billing
 * (coin packs + remove ads). Results are handed to the page through NP.Store._native.
 */
class Monetization {

    static final String[] CONSUMABLES = {"coins_100", "coins_300", "coins_1000"};
    static final String REMOVE_ADS = "remove_ads";

    /** No interstitial in the first minutes of a session, and at most one every 4 minutes. */
    private static final long INTERSTITIAL_FIRST_MS = 3 * 60 * 1000L;
    private static final long INTERSTITIAL_GAP_MS = 4 * 60 * 1000L;

    private final Activity activity;
    private final WebView web;
    private final SharedPreferences prefs;
    private final long sessionStart = SystemClock.elapsedRealtime();
    private final AtomicBoolean adsStarted = new AtomicBoolean(false);
    private final Map<String, ProductDetails> details = new HashMap<>();

    private BillingClient billing;
    private boolean pageReady;
    private RewardedAd rewarded;
    private boolean rewardedLoading;
    private InterstitialAd interstitial;
    private boolean interstitialLoading;
    private long lastInterstitial;

    Monetization(Activity activity, WebView web) {
        this.activity = activity;
        this.web = web;
        this.prefs = activity.getSharedPreferences("nonati", Activity.MODE_PRIVATE);
    }

    void start() {
        startConsentThenAds();
        billing = BillingClient.newBuilder(activity)
            .setListener(this::onPurchasesUpdated)
            .enablePendingPurchases(PendingPurchasesParams.newBuilder().enableOneTimeProducts().build())
            .enableAutoServiceReconnection()
            .build();
        billing.startConnection(new BillingClientStateListener() {
            @Override
            public void onBillingSetupFinished(@NonNull BillingResult r) {
                if (r.getResponseCode() == BillingClient.BillingResponseCode.OK) {
                    queryProducts();
                    restorePurchases();
                }
            }

            @Override
            public void onBillingServiceDisconnected() { }
        });
    }

    void destroy() {
        if (billing != null) billing.endConnection();
    }

    boolean adsRemoved() {
        return prefs.getBoolean("adsRemoved", false);
    }

    /** Called by the page once its save is loaded: pending purchases can now be delivered. */
    void pageReady() {
        pageReady = true;
        queryProducts();
        restorePurchases();
    }

    // ---------------------------------------------------------------- Ads

    private void startConsentThenAds() {
        ConsentInformation info = UserMessagingPlatform.getConsentInformation(activity);
        ConsentRequestParameters params = new ConsentRequestParameters.Builder().build();
        info.requestConsentInfoUpdate(activity, params,
            () -> UserMessagingPlatform.loadAndShowConsentFormIfRequired(activity, err -> {
                if (info.canRequestAds()) initAds();
            }),
            err -> {
                if (info.canRequestAds()) initAds();
            });
        if (info.canRequestAds()) initAds();
    }

    private void initAds() {
        if (!adsStarted.compareAndSet(false, true)) return;
        new Thread(() -> {
            MobileAds.initialize(activity, status -> { });
            activity.runOnUiThread(() -> {
                loadRewarded();
                loadInterstitial();
            });
        }).start();
    }

    private void loadRewarded() {
        if (!adsStarted.get() || rewarded != null || rewardedLoading) return;
        rewardedLoading = true;
        RewardedAd.load(activity, BuildConfig.ADMOB_REWARDED_ID, new AdRequest.Builder().build(),
            new RewardedAdLoadCallback() {
                @Override
                public void onAdLoaded(@NonNull RewardedAd ad) {
                    rewardedLoading = false;
                    rewarded = ad;
                }

                @Override
                public void onAdFailedToLoad(@NonNull LoadAdError e) {
                    rewardedLoading = false;
                }
            });
    }

    private void loadInterstitial() {
        if (!adsStarted.get() || adsRemoved() || interstitial != null || interstitialLoading) return;
        interstitialLoading = true;
        InterstitialAd.load(activity, BuildConfig.ADMOB_INTERSTITIAL_ID, new AdRequest.Builder().build(),
            new InterstitialAdLoadCallback() {
                @Override
                public void onAdLoaded(@NonNull InterstitialAd ad) {
                    interstitialLoading = false;
                    interstitial = ad;
                }

                @Override
                public void onAdFailedToLoad(@NonNull LoadAdError e) {
                    interstitialLoading = false;
                }
            });
    }

    void showRewarded() {
        activity.runOnUiThread(() -> {
            RewardedAd ad = rewarded;
            if (ad == null) {
                loadRewarded();
                js("onRewarded", "false", "'noad'");
                return;
            }
            rewarded = null;
            final boolean[] earned = {false};
            ad.setFullScreenContentCallback(new FullScreenContentCallback() {
                @Override
                public void onAdDismissedFullScreenContent() {
                    js("onRewarded", String.valueOf(earned[0]), earned[0] ? "null" : "'cancel'");
                    loadRewarded();
                }

                @Override
                public void onAdFailedToShowFullScreenContent(@NonNull AdError e) {
                    js("onRewarded", "false", "'noad'");
                    loadRewarded();
                }
            });
            ad.show(activity, reward -> earned[0] = true);
        });
    }

    void maybeShowInterstitial() {
        activity.runOnUiThread(() -> {
            if (adsRemoved()) return;
            long now = SystemClock.elapsedRealtime();
            if (now - sessionStart < INTERSTITIAL_FIRST_MS) return;
            if (lastInterstitial != 0 && now - lastInterstitial < INTERSTITIAL_GAP_MS) return;
            InterstitialAd ad = interstitial;
            if (ad == null) {
                loadInterstitial();
                return;
            }
            interstitial = null;
            lastInterstitial = now;
            ad.setFullScreenContentCallback(new FullScreenContentCallback() {
                @Override
                public void onAdDismissedFullScreenContent() {
                    loadInterstitial();
                }
            });
            ad.show(activity);
        });
    }

    // ------------------------------------------------------------ Billing

    void queryProducts() {
        if (billing == null || !billing.isReady()) return;
        List<QueryProductDetailsParams.Product> list = new ArrayList<>();
        for (String id : CONSUMABLES) list.add(product(id));
        list.add(product(REMOVE_ADS));
        billing.queryProductDetailsAsync(
            QueryProductDetailsParams.newBuilder().setProductList(list).build(),
            (r, result) -> {
                if (r.getResponseCode() != BillingClient.BillingResponseCode.OK) return;
                JSONObject prices = new JSONObject();
                synchronized (details) {
                    for (ProductDetails d : result.getProductDetailsList()) {
                        details.put(d.getProductId(), d);
                        ProductDetails.OneTimePurchaseOfferDetails o = d.getOneTimePurchaseOfferDetails();
                        if (o != null) {
                            try { prices.put(d.getProductId(), o.getFormattedPrice()); } catch (Exception ignored) { }
                        }
                    }
                }
                if (pageReady) js("onProducts", JSONObject.quote(prices.toString()));
            });
    }

    private static QueryProductDetailsParams.Product product(String id) {
        return QueryProductDetailsParams.Product.newBuilder()
            .setProductId(id).setProductType(BillingClient.ProductType.INAPP).build();
    }

    void buy(String productId) {
        activity.runOnUiThread(() -> {
            ProductDetails d;
            synchronized (details) { d = details.get(productId); }
            if (billing == null || !billing.isReady() || d == null) {
                js("onPurchaseFailed", JSONObject.quote(productId), "'unavailable'");
                queryProducts();
                return;
            }
            List<BillingFlowParams.ProductDetailsParams> p = new ArrayList<>();
            p.add(BillingFlowParams.ProductDetailsParams.newBuilder().setProductDetails(d).build());
            BillingResult r = billing.launchBillingFlow(activity,
                BillingFlowParams.newBuilder().setProductDetailsParamsList(p).build());
            if (r.getResponseCode() != BillingClient.BillingResponseCode.OK) {
                js("onPurchaseFailed", JSONObject.quote(productId), "'error'");
            }
        });
    }

    private void onPurchasesUpdated(@NonNull BillingResult r, List<Purchase> purchases) {
        int code = r.getResponseCode();
        if (code == BillingClient.BillingResponseCode.OK && purchases != null) {
            for (Purchase p : purchases) handlePurchase(p);
        } else if (code == BillingClient.BillingResponseCode.USER_CANCELED) {
            js("onPurchaseFailed", "''", "'cancel'");
        } else if (code == BillingClient.BillingResponseCode.ITEM_ALREADY_OWNED) {
            restorePurchases();
        } else {
            js("onPurchaseFailed", "''", "'error'");
        }
    }

    private void restorePurchases() {
        if (billing == null || !billing.isReady()) return;
        billing.queryPurchasesAsync(
            QueryPurchasesParams.newBuilder().setProductType(BillingClient.ProductType.INAPP).build(),
            (r, list) -> {
                if (r.getResponseCode() != BillingClient.BillingResponseCode.OK) return;
                boolean ownsRemoveAds = false;
                for (Purchase p : list) {
                    if (p.getProducts().contains(REMOVE_ADS)
                        && p.getPurchaseState() == Purchase.PurchaseState.PURCHASED) ownsRemoveAds = true;
                    handlePurchase(p);
                }
                if (ownsRemoveAds) setAdsRemoved();
            });
    }

    private void handlePurchase(Purchase p) {
        if (p.getPurchaseState() == Purchase.PurchaseState.PENDING) {
            js("onPurchaseFailed", JSONObject.quote(first(p)), "'pending'");
            return;
        }
        if (p.getPurchaseState() != Purchase.PurchaseState.PURCHASED) return;
        String id = first(p);
        if (REMOVE_ADS.equals(id)) {
            setAdsRemoved();
            if (!p.isAcknowledged()) {
                billing.acknowledgePurchase(AcknowledgePurchaseParams.newBuilder()
                    .setPurchaseToken(p.getPurchaseToken()).build(), res -> { });
                if (pageReady) js("onPurchase", JSONObject.quote(id), JSONObject.quote(p.getPurchaseToken()));
            }
            return;
        }
        // Coins: the page adds them and saves, then calls finishPurchase() which consumes.
        if (pageReady) js("onPurchase", JSONObject.quote(id), JSONObject.quote(p.getPurchaseToken()));
    }

    /** The page has saved the coins for this purchase: consume it so it can be bought again. */
    void finishPurchase(String productId, String token) {
        if (REMOVE_ADS.equals(productId) || billing == null) return;
        billing.consumeAsync(ConsumeParams.newBuilder().setPurchaseToken(token).build(), (r, t) -> { });
    }

    private void setAdsRemoved() {
        if (adsRemoved()) return;
        prefs.edit().putBoolean("adsRemoved", true).apply();
        interstitial = null;
        js("onAdsRemoved");
    }

    private static String first(Purchase p) {
        List<String> ids = p.getProducts();
        return ids.isEmpty() ? "" : ids.get(0);
    }

    // ---------------------------------------------------------------- JS

    private void js(String fn, String... args) {
        String call = "window.NP&&NP.Store&&NP.Store._native." + fn + "(" + String.join(",", args) + ")";
        activity.runOnUiThread(() -> web.evaluateJavascript(call, null));
    }
}
