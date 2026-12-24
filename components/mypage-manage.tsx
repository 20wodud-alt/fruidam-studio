"use client";
import type { ReactNode } from "react";
import { ArrowRight, FileImage, Package, ShieldCheck, Truck, Wallet } from "lucide-react";
import { orderLabels, won, type Claim, type Member, type SupplyOrder, type SupplyProduct } from "@/lib/commerce";

export type ManageTab =
  | "dashboard"
  | "manage-orders"
  | "manage-claims"
  | "manage-settlements";

type ActFn = (payload: Record<string, unknown>, message?: string) => Promise<boolean>;

export function MypageManage({
  tab,
  member,
  products,
  orders,
  claims,
  busy,
  act,
  onSwitchTab,
}: {
  tab: ManageTab;
  member: Member;
  products: SupplyProduct[];
  orders: SupplyOrder[];
  claims: Claim[];
  busy: boolean;
  act: ActFn;
  onSwitchTab: (next: ManageTab) => void;
}) {
  const isAdmin = member.role === "admin";
  const managedProducts = isAdmin
    ? products
    : products.filter(p => p.supplierId === member.id);

  const unsettledAmount = orders
    .filter(o => o.status === "delivered" && !o.settledAt)
    .reduce((n, o) => n + o.amount - Math.round((o.amount * o.commission) / 10000), 0);

  const eligibleSettlements = orders.filter(
    o =>
      o.status === "delivered" &&
      !o.settledAt &&
      !claims.some(c => c.orderId === o.id && c.status !== "resolved")
  );

  return (
    <div className="fd-mypage-stack">
      {tab === "dashboard" && (
        <>
          <div className="fd-stat-grid">
            <StatCard icon={<FileImage size={18} />} title="등록 상품" value={managedProducts.length} suffix="개" />
            <StatCard
              icon={<Package size={18} />}
              title="진행 중인 주문"
              value={orders.filter(o => !["delivered", "cancelled", "payment_pending"].includes(o.status)).length}
              suffix="건"
            />
            <StatCard
              icon={<Truck size={18} />}
              title="배송 완료"
              value={orders.filter(o => o.status === "delivered").length}
              suffix="건"
            />
            <StatCard icon={<Wallet size={18} />} title="미정산 공급금액" value={won(unsettledAmount)} suffix="" />
          </div>

          <section className="fd-mypage-card">
            <div className="fd-between" style={{ marginBottom: 14 }}>
              <h3 style={{ margin: 0 }}>최근 주문</h3>
              <button type="button" className="fd-text-link" onClick={() => onSwitchTab("manage-orders")}>
                전체 보기 <ArrowRight size={15} />
              </button>
            </div>
            <SupplierOrderList orders={orders.slice(0, 5)} canMutate={isAdmin} busy={busy} act={act} />
          </section>
        </>
      )}

      {tab === "manage-orders" && (
        <section className="fd-mypage-card">
          <div className="fd-table-toolbar" style={{ marginBottom: 14 }}>
            <p style={{ margin: 0 }}>
              총 <strong>{orders.length}</strong>건 · 공급처별 개별 배송
            </p>
          </div>
          <SupplierOrderList orders={orders} canMutate={isAdmin} busy={busy} act={act} />
        </section>
      )}

      {tab === "manage-claims" && (
        <section className="fd-mypage-card">
          <h3 style={{ marginBottom: 14 }}>문제 접수 ({claims.length}건)</h3>
          {claims.length ? (
            <div className="fd-claim-list">
              {claims.map(c => (
                <article className="fd-panel" key={c.id}>
                  <div className="fd-between">
                    <strong>
                      {c.type} · {c.resolution === "refund" ? "환불 요청" : "재배송 요청"}
                    </strong>
                    <span className="fd-status">
                      {c.status === "open" ? "접수" : c.status === "reviewing" ? "확인 중" : "처리 완료"}
                    </span>
                  </div>
                  <p>{c.description}</p>
                  <a href={c.photo} target="_blank" rel="noreferrer">
                    접수 사진 보기 ↗
                  </a>
                  {c.reply && <p className="fd-reply">공급처 답변: {c.reply}</p>}
                  {isAdmin && (
                    <form
                      className="fd-inline-form"
                      onSubmit={e => {
                        e.preventDefault();
                        const f = new FormData(e.currentTarget);
                        void act({ action: "claimReply", id: c.id, reply: f.get("reply") });
                      }}
                    >
                      <input name="reply" placeholder="확인 내용과 처리 안내를 입력하세요" required />
                      <button type="submit" className="fd-button small" disabled={busy}>
                        답변 등록
                      </button>
                    </form>
                  )}
                </article>
              ))}
            </div>
          ) : (
            <div className="fd-empty">
              <span><ShieldCheck size={26} /></span>
              <h2>접수된 문제가 없습니다.</h2>
              <p>상품·배송 문제가 접수되면 이곳에서 확인하고 답변할 수 있습니다.</p>
            </div>
          )}
        </section>
      )}

      {tab === "manage-settlements" && (
        <div className="fd-panel">
          <div className="fd-between">
            <div>
              <h2>주간 정산</h2>
              <p>배송 완료 · 미정산 · 분쟁 없는 주문 기준</p>
            </div>
            {isAdmin && (
              <button
                type="button"
                className="fd-button small"
                disabled={busy || !eligibleSettlements.length}
                onClick={() => {
                  if (
                    window.confirm(
                      "실제 송금을 완료한 주문만 지급 완료로 기록합니다. 송금을 완료하셨나요?"
                    )
                  ) {
                    void act(
                      { action: "settle", ids: eligibleSettlements.map(o => o.id) },
                      "정산 지급 완료를 기록했습니다."
                    );
                  }
                }}
              >
                송금 완료 기록
              </button>
            )}
          </div>
          <div className="fd-total fd-between">
            <span>정산 대상 {eligibleSettlements.length}건</span>
            <strong>{won(unsettledAmount)}</strong>
          </div>
          <div className="fd-table-wrap">
            <table>
              <thead>
                <tr>
                  <th>주문·상품</th>
                  <th>배송비 포함 공급금액</th>
                  <th>수수료</th>
                  <th>정산액</th>
                  <th>지급 상태</th>
                </tr>
              </thead>
              <tbody>
                {orders
                  .filter(o => o.status === "delivered")
                  .map(o => (
                    <tr key={o.id}>
                      <td>
                        {o.productName}
                        <small>{o.id.slice(0, 8)}</small>
                      </td>
                      <td>{won(o.amount)}</td>
                      <td>{won(Math.round((o.amount * o.commission) / 10000))}</td>
                      <td>{won(o.amount - Math.round((o.amount * o.commission) / 10000))}</td>
                      <td>
                        {o.settledAt
                          ? "지급 완료"
                          : eligibleSettlements.includes(o)
                          ? "정산 대기"
                          : "분쟁 확인 중"}
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
          {!orders.some(o => o.status === "delivered") && (
            <p className="fd-caption">배송 완료된 주문이 없습니다.</p>
          )}
          <p className="fd-caption">
            주 1회 운영자가 내역 확인 후 직접 송금합니다. 지급 완료 기록은 은행 송금을 실행하지 않습니다.
          </p>
        </div>
      )}

    </div>
  );
}

function StatCard({
  icon,
  title,
  value,
  suffix,
}: {
  icon: ReactNode;
  title: string;
  value: string | number;
  suffix: string;
}) {
  return (
    <article className="fd-stat">
      <div>
        {title}
        {icon}
      </div>
      <strong>
        {value}
        <small>{suffix}</small>
      </strong>
    </article>
  );
}

function SupplierOrderList({
  orders,
  canMutate,
  busy,
  act,
}: {
  orders: SupplyOrder[];
  canMutate: boolean;
  busy: boolean;
  act: ActFn;
}) {
  if (!orders.length) {
    return (
      <div className="fd-empty">
        <span><Package size={26} /></span>
        <h2>아직 주문이 없습니다.</h2>
        <p>발주가 등록되면 출고와 배송 진행 상황을 이곳에서 관리할 수 있습니다.</p>
      </div>
    );
  }

  return (
    <div className="fd-orders">
      {orders.map(o => (
        <article className="fd-order" key={o.id}>
          <div className="fd-between">
            <span className={`fd-status ${o.status}`}>{orderLabels[o.status]}</span>
            <small>
              {new Date(o.createdAt).toLocaleDateString("ko-KR")} · {o.id.slice(0, 8)}
            </small>
          </div>
          <div className="fd-order-body">
            <div>
              <h3>{o.productName}</h3>
              <p>
                {o.optionLabel} · {o.quantity}개
              </p>
              <small>
                {o.recipient} · {o.phone}
                <br />
                {o.address}
              </small>
              {o.tracking && (
                <p className="fd-tracking">
                  {o.carrier} · {o.tracking}
                </p>
              )}
            </div>
            <strong>
              {won(o.amount)}
              <small>배송비 포함</small>
              {!!o.shippingSurcharge && (
                <small>지역 추가 배송비 {won(o.shippingSurcharge)} 포함</small>
              )}
            </strong>
          </div>
          {canMutate && (
            <div className="fd-order-actions">
              {o.status === "paid" && (
                <button
                  type="button"
                  className="fd-button small"
                  disabled={busy}
                  onClick={() => void act({ action: "orderStatus", id: o.id, status: "preparing" })}
                >
                  출고 준비 시작
                </button>
              )}
              {o.status === "preparing" && (
                <form
                  className="fd-inline-form"
                  onSubmit={e => {
                    e.preventDefault();
                    const f = new FormData(e.currentTarget);
                    void act({
                      action: "orderStatus",
                      id: o.id,
                      status: "shipping",
                      carrier: f.get("carrier"),
                      tracking: f.get("tracking"),
                    });
                  }}
                >
                  <input name="carrier" placeholder="택배사" required />
                  <input name="tracking" placeholder="송장번호" required />
                  <button type="submit" className="fd-button small" disabled={busy}>
                    송장 등록
                  </button>
                </form>
              )}
              {o.status === "shipping" && (
                <button
                  type="button"
                  className="fd-button small"
                  disabled={busy}
                  onClick={() => void act({ action: "orderStatus", id: o.id, status: "delivered" })}
                >
                  배송 완료 기록
                </button>
              )}
            </div>
          )}
        </article>
      ))}
    </div>
  );
}
