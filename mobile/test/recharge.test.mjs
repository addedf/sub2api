import assert from 'node:assert/strict'
import test from 'node:test'
import { rechargeAmount, rechargeMethods } from '../src/utils/recharge.ts'

const method = {
  payment_type: 'alipay', currency: 'CNY', fee_rate: 0, fee_rate_min: 0, fee_rate_max: 0,
  daily_limit: 0, single_min: 0, single_max: 0,
}
const checkout = { balance_disabled: false, methods: { alipay: method } }

test('checkout-info lists enabled providers without an available flag', () => {
  assert.deepEqual(rechargeMethods(true, checkout), [{ key: 'alipay', label: '支付宝' }])
})

test('explicitly disabled methods are hidden and custom display names persist', () => {
  const methods = {
    alipay: { ...method, available: false },
    local: { ...method, payment_type: 'local', available: true, display_name: 'Local' },
  }
  assert.deepEqual(rechargeMethods(true, { ...checkout, methods }), [{ key: 'local', label: 'Local' }])
})

test('the payment switch, balance switch and real channel list are all required', () => {
  assert.deepEqual(rechargeMethods(false, checkout), [])
  assert.deepEqual(rechargeMethods(undefined, checkout), [])
  assert.deepEqual(rechargeMethods(true, { ...checkout, balance_disabled: true }), [])
  assert.deepEqual(rechargeMethods(true, { ...checkout, methods: {} }), [])
  assert.deepEqual(rechargeMethods(true, null), [])
})

test('numeric input and restored text override a preset until cleared', () => {
  for (const value of [66, '66']) assert.equal(rechargeAmount(20, value, false), 66)
  assert.equal(rechargeAmount(20, '', false), 20)
})

test('invalid input never silently falls back to the previous amount', () => {
  for (const value of [0, '0', -1, 0.001, 66.666, Number.MAX_SAFE_INTEGER + 1, NaN, Infinity, '1e']) {
    assert.equal(rechargeAmount(20, value, false), null)
  }
  assert.equal(rechargeAmount(20, '', true), null)
})
