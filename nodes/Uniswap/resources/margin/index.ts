import type { INodeProperties } from 'n8n-workflow';

export const marginDescription: INodeProperties[] = [
                {
			"displayName": "Operation",
			"name": "operation",
			"type": "options",
			"noDataExpression": true,
			"displayOptions": {
				"show": {
					"resource": [
						"Margin"
					]
				}
			},
			"options": [
				{
					"name": "Margin Quote",
					"value": "Margin Quote",
					"action": "Get a margin quote",
					"description": "Prices a margin action (opening, closing, or managing a leveraged position) and returns both the execution subtree `POST /plan` consumes and the projections a confirmation modal renders.\n\nOne endpoint prices every action, in either direction. The market is addressed in TRADER terms (`exposureToken`, `counterToken`, `direction`), never in venue terms: `direction` alone decides which side is collateral and which is debt, so a client never sends a collateral/debt pair and never reorders the pair to mean short.\n\nAn `open` also names the exact market it opens on, `open.marketId` as `GET /margin/markets` lists it, which must be the request's pair on the side `direction` puts it. The quote prices that market alone and refuses with that market's own error rather than moving the open to another market or venue. The manage keys take their market from the position.\n\nThe body is a shared block plus exactly one of ten action keys. Two shared blocks are required-or-forbidden per key rather than optional: the wallet block (`walletToken`, `walletChainId`, `swapConfig`) is forbidden on `increaseLeverage` and `decreaseLeverage` and required on the other eight, and the leverage leg's tolerance (exactly one of the top-level `slippageTolerance` or `autoSlippage`) is forbidden on `addEquity` and `withdrawEquity` and required on the other eight. See `MarginQuoteRequest` for the per-key rules.\n\nTwo tolerances, neither defaulting from the other: the top-level `slippageTolerance` bounds the LEVERAGE leg, the flash-accounted debt-funded swap inside the router, and derives the calldata bounds that act as the MEV backstop. A key with a leverage swap sends it or `autoSlippage`, never both: `autoSlippage` resolves to the tolerance `POST /quote`'s auto gives the leverage swap, the position chain's fixed auto tolerance, or on a chain without one (e.g. Ethereum mainnet), where `POST /quote` prices its auto from the trade, that auto from what the routing service quoted the served swap at, from 0.5% to 5.5%. Pricing from the trade can price the quote a second time, when that auto is above 0.5%. `swapConfig` bounds the WALLET-side swap with `swapConfig.slippageTolerance` or `swapConfig.autoSlippage`, never both; `swapConfig.autoSlippage` resolves to the tolerance `POST /quote`'s auto gives that swap, from its own quote, and is echoed as `funding.slippageTolerance`. Funding from another chain on `swapConfig.autoSlippage` gives each swap its own chain's auto, as a chained `POST /quote` route's swaps take it.\n\nUnits: amounts are decimal strings in the token's native decimals, leverage is a decimal string, and prices, the liquidation health factors and borrow rates are unsuffixed 18-decimal fixed point. Every response enum is serialized, including at its default value.\n\n**All ten action keys are served.**\n\n`close` is the one with nothing to solve and a risk none of the others carry: the debt it must clear KEEPS GROWING between the read and the router repaying it, so `debtToRepay` deliberately EXCEEDS what the position owes. The over-buy is the projected accrual over the inclusion window plus a small safety margin, and a trailing `SWEEP` returns whatever the buffer did not need. A close therefore reports `debtRepaid` (the debt itself) and `collateralReturned`, and reports NO leverage, liquidation price or health factor, because the position it describes will not exist. A position whose collateral cannot cover buying its debt back within the slippage-padded cap is refused with a 422 `MARGIN_CLOSE_UNFUNDABLE` rather than answered with a negative payout.\n\nA composite populates MORE than one operation, in the order they execute, and the equity side sits on opposite ends depending on which way it moves. A supply goes FIRST, because it strictly lowers LTV, so the borrow that follows is the only step raising it. A withdrawal goes LAST, matching what the router does. Both withdraw composites currently pay out ONLY in the position's collateral token, because the swap that would sell the proceeds is not priced yet.\n\nWhich direction an action swaps in is decided by the SOLVE, not by the key. A target above what the position already holds buys collateral with borrowed funds and emits `INCREASE_POSITION` with `collateralToBuy` and `maxDebtIn`; a target below it sells collateral to repay debt and emits `DECREASE_POSITION` with `debtToRepay` and `maxCollateralIn`. `addEquityAndDecreaseLeverage` does BOTH depending on the numbers: deleveraging does not imply selling, it implies the equity grew faster than the size, so a modest target still buys while an aggressive one sells. The bound is always on the side the router gives up.\n\nAll six leverage-target keys (`increaseLeverage`, `decreaseLeverage` and the four equity composites) price whichever leg the solve's sign calls for, through the same v4 quoter: a target the position reaches by buying prices a leverage leg, and one it can only reach by selling prices a deleverage leg. So `addEquityAndDecreaseLeverage` normally still BUYS, and a target low enough to need a sale is priced as a `DECREASE_POSITION` rather than refused. What IS refused is a target that leaves the position exactly where it is with no equity moving, which is a `MARGIN_INTENT_MISMATCH` rather than an empty operation.\n\n`increaseLeverage` and `decreaseLeverage` hold EQUITY and move only the debt, which is the mirror of the equity keys. Both price a leverage-side leg, so both require the top-level `slippageTolerance`, and both forbid the wallet rail entirely: nothing crosses the wallet boundary, so neither serves a `funding` block. The key is an ASSERTION about which way leverage moves, checked before the leverage leg is priced (on the two add composites the wallet-side funding swap is priced first, since the target is measured against the equity it actually delivers, so a funding refusal precedes an intent mismatch there): a target on the wrong side of the position's current leverage is refused with `MARGIN_INTENT_MISMATCH` naming the key that fits (an `increaseLeverage` aimed below current leverage names `decreaseLeverage`, and the composites are corrected on their leverage axis only), while a target exactly at the current leverage satisfies either key. A target past the LTV ceiling is refused with a 422 `MARGIN_LEVERAGE_EXCEEDS_MAX`. A target the position reaches by buying is held to the borrow-side ceiling `GET /margin/markets` serves as `maxLeverage`, read for the position's own account; one it reaches by selling is held to the liquidation LTV alone, because the venue checks no LTV on a repay, so a position that drifted past the borrow-side ceiling can still step down. Both withdraw composites are the exception: they are held to the withdrawal ceiling below whichever way they swap, since a repay in the same plan does not relax the ceiling a withdrawal is held to.\n\nThe two equity keys swap nothing on the leverage side: they move the margin and nothing else, which makes leverage fall on an add and rise on a withdrawal. On a `LONG`, a debt-margin `LONG` below, the margin is the debt: `addEquity` repays debt (`REPAY`) and `withdrawEquity` borrows debt to the wallet (`BORROW`), and the collateral, so the size, does not move. On a `SHORT` the margin is the collateral: `addEquity` supplies it (`ADD_COLLATERAL`) and `withdrawEquity` withdraws it (`WITHDRAW`), and the debt, so the size, does not move. `direction` is the side the trader holds. A market that reads one way is refused in the other with a 400 `MARGIN_MIRRORED_READING`. A pair of two volatile tokens (WBTC against WETH) is one account read either way, so it moves its debt as a `LONG` and its collateral as a `SHORT`, and the `maxWithdrawable` its row serves is sized for the reading `GET /margin/positions` serves it in; once the reading it was opened in is recorded, the other reading is refused the same way. Neither serves an `effectivePrice`, because there is no swap for one to describe, and each serves that single operation.\n\nOn a debt-margin `LONG`, `addEquity` converts `walletToken` into the debt token (paying in the debt token itself prices no funding), and its repay may not exceed what the position owes: a larger one is refused with a 422 `MARGIN_REPAY_EXCEEDS_DEBT`, and one that would leave the position owing under 10,000 raw units, the whole debt repaid included, with a 400 `MARGIN_DUST_DEBT`. A repay of the whole debt read at quote time still leaves the interest accrued until it lands, so `addEquity` repays at most the debt less 10,000 raw units, and `close` exits the position entirely. A debt-margin `LONG`'s `withdrawEquity` borrows, so it needs the market openable on the position's venue as an increase does, and the venue must lend the amount.\n\n`withdrawEquity` currently pays out ONLY in the token the position pays out, its debt token on a debt-margin `LONG` and its collateral on every other position: its `walletToken` must equal that token, and any other value is refused with `MARGIN_FUNDING_SWAP_UNSUPPORTED`, because the swap that would sell the proceeds is not priced yet. A withdrawal is also held under the lower of the venue's liquidation threshold and the LTV the venue lends at, with headroom for interest and price drift, so a request that would land the position on the edge is refused with a 422 `MARGIN_LEVERAGE_EXCEEDS_MAX`.\n\nA Compound v3 liquidation can leave the account a base supply (the leftover its finished row serves as `maxWithdrawable`). A debt-margin `LONG` `withdrawEquity` on that `subId` claims it: any `amount` up to the leftover is served as one `BORROW` of the whole leftover read at quote time, with no `maxLtvAfter`, `display.size` `\"0\"` and none of the other projections, and `POST /plan` withdraws all of it as it stands when the transaction lands, refusing an echoed amount above it with a 422 `MARGIN_POSITION_CHANGED`. An `amount` above the leftover is refused with a 422 `MARGIN_LEVERAGE_EXCEEDS_MAX`; a `subId` holding neither a position nor a leftover of at least 10,000 raw units, with a 400 `MARGIN_POSITION_NOT_FOUND`. A claim the comet would revert is refused by the quote and by `POST /plan`: while it pauses withdrawals with a 422 `MARGIN_VENUE_WITHDRAWALS_UNAVAILABLE`, and while it holds less of the base token than the leftover with a 422 `MARGIN_INSUFFICIENT_BORROW_LIQUIDITY`.",
					"routing": {
						"request": {
							"method": "POST",
							"url": "=/margin/quote"
						}
					}
				},
				{
					"name": "Margin Encode",
					"value": "Margin Encode",
					"action": "Encode a margin transaction",
					"description": "Returns the transaction that executes a margin quote: the calldata for the margin router, with its gas limit and gas price. It is the margin counterpart of `POST /swap`, and replaces `POST /plan` for a quote that needs one transaction.\n\nPass the `POST /margin/quote` response as `marginQuote`, unmodified. The quote is re-priced against the chain with the same checks `POST /plan` runs, so a quote the market has moved away from is refused rather than encoded.\n\nOnly a quote with no `execution.funding` is accepted: the wallet must already hold the position's collateral token on the position's chain. A quote with funding is refused with `MARGIN_FUNDING_NOT_SUPPORTED`.\n\nWhen the quote carried `permitData`, sign it and pass it back with the `signature`. Without them, a wallet whose Permit2 allowance for the margin router does not cover the deposit is refused with `MARGIN_PERMIT_REQUIRED`.\n\nOn an open, this call allocates the position's `subId` and holds it until five minutes after `deadline`, so that two opens in flight for one wallet never share a sub-account. The hold is keyed on the quote's `requestId`: encoding the same quote again returns the same `subId` under the same hold, while each new quote's encode takes another. Call it when the user confirms, not on every quote refresh: a caller holding four unsent opens on one wallet, or eight live holds on it, counting those of its `POST /plan` opens, is refused with a 429 `MARGIN_SUBID_CLAIMS_PER_OWNER_EXCEEDED` until one lapses or lands on chain.",
					"routing": {
						"request": {
							"method": "POST",
							"url": "=/margin/encode"
						}
					}
				}
			],
			"default": ""
		},
		{
			"displayName": "POST /margin/quote",
			"name": "operation",
			"type": "notice",
			"typeOptions": {
				"theme": "info"
			},
			"default": "",
			"displayOptions": {
				"show": {
					"resource": [
						"Margin"
					],
					"operation": [
						"Margin Quote"
					]
				}
			}
		},
		{
			"displayName": "X Agent Info",
			"name": "x-agent-info",
			"description": "Optional attribution hint for AI-agent traffic; send it if an AI agent built or operates your integration. The value is a JSON object with up to three fields: `decision_origin` (required, exactly `autonomous` or `human_mediated`, case-sensitive), `integration_name` (optional string naming your integration, e.g. `my-trading-bot`), and `version` (optional string identifying your integration's version). Any other key is dropped, never rejected. The raw value must be at most 1024 bytes of printable US-ASCII (`0x20`-`0x7E`), so send non-ASCII text as JSON `\\u` escapes; `integration_name` and `version` are each limited to 256 UTF-16 code units and may not contain control characters, U+2028, U+2029, or U+FFFD. Send the header once: repeated header lines are joined with `, ` and the joined string is what gets parsed, so two complete objects fail as invalid JSON while a single object split across two lines still parses. The header is analytics-only and never affects the request: omitting it, sending it, or sending a value that fails these rules never changes the response status, body, or swap behavior. A value that fails to parse is dropped and reported by the `x-agent-info-status` response header. Never put a user ID, wallet address, email, session token, or API key in these fields.",
			"default": "{\"decision_origin\":\"autonomous\",\"integration_name\":\"my-trading-bot\",\"version\":\"1.4.0\"}",
			"type": "string",
			"routing": {
				"request": {
					"headers": {
						"x-agent-info": "={{ $value }}"
					}
				}
			},
			"displayOptions": {
				"show": {
					"resource": [
						"Margin"
					],
					"operation": [
						"Margin Quote"
					]
				}
			}
		},
		{
			"displayName": "POST /margin/quote<br/><br/>There's no body available for request, kindly use HTTP Request node to send body",
			"name": "operation",
			"type": "notice",
			"default": "",
			"displayOptions": {
				"show": {
					"resource": [
						"Margin"
					],
					"operation": [
						"Margin Quote"
					]
				}
			}
		},
		{
			"displayName": "API Key (Header)",
			"name": "security_apikey",
			"type": "string",
			"default": "",
			"description": "API key for apiKey (header: x-api-key)",
			"required": false,
			"routing": {
				"request": {
					"headers": {
						"x-api-key": "={{ $value }}"
					}
				}
			},
			"displayOptions": {
				"show": {
					"resource": [
						"Margin"
					],
					"operation": [
						"Margin Quote"
					]
				}
			}
		},
		{
			"displayName": "POST /margin/encode",
			"name": "operation",
			"type": "notice",
			"typeOptions": {
				"theme": "info"
			},
			"default": "",
			"displayOptions": {
				"show": {
					"resource": [
						"Margin"
					],
					"operation": [
						"Margin Encode"
					]
				}
			}
		},
		{
			"displayName": "X Agent Info",
			"name": "x-agent-info",
			"description": "Optional attribution hint for AI-agent traffic; send it if an AI agent built or operates your integration. The value is a JSON object with up to three fields: `decision_origin` (required, exactly `autonomous` or `human_mediated`, case-sensitive), `integration_name` (optional string naming your integration, e.g. `my-trading-bot`), and `version` (optional string identifying your integration's version). Any other key is dropped, never rejected. The raw value must be at most 1024 bytes of printable US-ASCII (`0x20`-`0x7E`), so send non-ASCII text as JSON `\\u` escapes; `integration_name` and `version` are each limited to 256 UTF-16 code units and may not contain control characters, U+2028, U+2029, or U+FFFD. Send the header once: repeated header lines are joined with `, ` and the joined string is what gets parsed, so two complete objects fail as invalid JSON while a single object split across two lines still parses. The header is analytics-only and never affects the request: omitting it, sending it, or sending a value that fails these rules never changes the response status, body, or swap behavior. A value that fails to parse is dropped and reported by the `x-agent-info-status` response header. Never put a user ID, wallet address, email, session token, or API key in these fields.",
			"default": "{\"decision_origin\":\"autonomous\",\"integration_name\":\"my-trading-bot\",\"version\":\"1.4.0\"}",
			"type": "string",
			"routing": {
				"request": {
					"headers": {
						"x-agent-info": "={{ $value }}"
					}
				}
			},
			"displayOptions": {
				"show": {
					"resource": [
						"Margin"
					],
					"operation": [
						"Margin Encode"
					]
				}
			}
		},
		{
			"required": true,
			"displayName": "Margin Quote",
			"name": "marginQuote",
			"type": "json",
			"default": "{\n  \"execution\": {\n    \"positionChainId\": 1,\n    \"counterToken\": {},\n    \"funding\": {\n      \"tokenInChainId\": {},\n      \"input\": {\n        \"maximumAmount\": {}\n      },\n      \"output\": {\n        \"amount\": {},\n        \"minimumAmount\": {}\n      },\n      \"slippageTolerance\": {},\n      \"minBridgeOut\": {},\n      \"steps\": [\n        {\n          \"tokenIn\": {},\n          \"tokenInChainId\": {},\n          \"tokenOut\": {},\n          \"tokenOutChainId\": {},\n          \"slippage\": {}\n        }\n      ]\n    },\n    \"legs\": [\n      {\n        \"operations\": [\n          {\n            \"collateralToBuy\": {},\n            \"maxDebtIn\": {},\n            \"debtToRepay\": {},\n            \"maxCollateralIn\": {},\n            \"amount\": {},\n            \"minHopPrice\": {},\n            \"effectivePrice\": {}\n          }\n        ]\n      }\n    ]\n  },\n  \"display\": {\n    \"leverage\": {},\n    \"effectivePrice\": {},\n    \"liquidationPrice\": {},\n    \"liquidationBonus\": {},\n    \"healthFactor\": {},\n    \"borrowRate\": {},\n    \"collateralRate\": {},\n    \"oraclePrice\": {},\n    \"collateralReturned\": {},\n    \"debtRepaid\": {},\n    \"accruedBorrowInterest\": {},\n    \"accruedCollateralInterest\": {}\n  },\n  \"gasEstimate\": {\n    \"eip1559\": {},\n    \"legacy\": {\n      \"gasLimit\": {},\n      \"gasFee\": {}\n    }\n  },\n  \"permitData\": {\n    \"domain\": {}\n  },\n  \"permitTransaction\": {\n    \"to\": {},\n    \"from\": {},\n    \"gasLimit\": {},\n    \"chainId\": {},\n    \"maxFeePerGas\": {},\n    \"maxPriorityFeePerGas\": {},\n    \"gasPrice\": {}\n  },\n  \"permitGasFee\": {}\n}",
			"description": "A priced margin action. `execution` is what `POST /plan` consumes; `display` is what the confirmation modal renders and is ignored by `/plan`.\n\nEvery enum field is serialized, including at its protobuf default value, so an absent enum never has to be read as a default, and every `repeated` field is serialized, as `[]` when empty. `optional` fields are absent when unset.",
			"routing": {
				"send": {
					"property": "marginQuote",
					"propertyInDotNotation": false,
					"type": "body",
					"value": "={{ JSON.parse($value) }}"
				}
			},
			"displayOptions": {
				"show": {
					"resource": [
						"Margin"
					],
					"operation": [
						"Margin Encode"
					]
				}
			}
		},
		{
			"displayName": "Signature",
			"name": "signature",
			"type": "string",
			"default": "",
			"description": "The signature over the quote's `permitData`. Required with `permitData`.",
			"routing": {
				"send": {
					"property": "signature",
					"propertyInDotNotation": false,
					"type": "body",
					"value": "={{ $value }}"
				}
			},
			"displayOptions": {
				"show": {
					"resource": [
						"Margin"
					],
					"operation": [
						"Margin Encode"
					]
				}
			}
		},
		{
			"displayName": "Permit Data",
			"name": "permitData",
			"type": "json",
			"default": "{\n  \"domain\": {}\n}",
			"description": "the permit2 message object for the customer to sign to permit spending by the permit2 contract.",
			"routing": {
				"send": {
					"property": "permitData",
					"propertyInDotNotation": false,
					"type": "body",
					"value": "={{ JSON.parse($value) }}"
				}
			},
			"displayOptions": {
				"show": {
					"resource": [
						"Margin"
					],
					"operation": [
						"Margin Encode"
					]
				}
			}
		},
		{
			"displayName": "Deadline",
			"name": "deadline",
			"type": "number",
			"default": 0,
			"description": "Unix time in seconds the transaction may be sent until. Must be after now and at most 900 seconds ahead. Defaults to 300 seconds ahead.",
			"routing": {
				"send": {
					"property": "deadline",
					"propertyInDotNotation": false,
					"type": "body",
					"value": "={{ $value }}"
				}
			},
			"displayOptions": {
				"show": {
					"resource": [
						"Margin"
					],
					"operation": [
						"Margin Encode"
					]
				}
			}
		},
		{
			"displayName": "Simulate Transaction",
			"name": "simulateTransaction",
			"type": "boolean",
			"default": false,
			"description": "If true, the transaction is simulated and its gas limit comes from the simulation.",
			"routing": {
				"send": {
					"property": "simulateTransaction",
					"propertyInDotNotation": false,
					"type": "body",
					"value": "={{ $value }}"
				}
			},
			"displayOptions": {
				"show": {
					"resource": [
						"Margin"
					],
					"operation": [
						"Margin Encode"
					]
				}
			}
		},
		{
			"displayName": "Urgency",
			"name": "urgency",
			"type": "string",
			"default": "",
			"description": "The urgency impacts the estimated gas price of the transaction. The higher the urgency, the higher the gas price, and the faster the transaction is likely to be selected from the mempool. Send the bare string form (e.g. `\"URGENT\"`) for the common case, or the object form `{ level, overrides }` to supply caller caps for `maxPriorityFeePerGas`, `maxFeePerGas`, and `gasLimit`. `NORMAL`, `FAST`, and `URGENT` are the canonical spellings and match `GasUrgency` on the liquidity endpoints. Mixed case such as `Normal` is rejected.",
			"routing": {
				"send": {
					"property": "urgency",
					"propertyInDotNotation": false,
					"type": "body",
					"value": "={{ $value }}"
				}
			},
			"displayOptions": {
				"show": {
					"resource": [
						"Margin"
					],
					"operation": [
						"Margin Encode"
					]
				}
			}
		},
		{
			"displayName": "API Key (Header)",
			"name": "security_apikey",
			"type": "string",
			"default": "",
			"description": "API key for apiKey (header: x-api-key)",
			"required": false,
			"routing": {
				"request": {
					"headers": {
						"x-api-key": "={{ $value }}"
					}
				}
			},
			"displayOptions": {
				"show": {
					"resource": [
						"Margin"
					],
					"operation": [
						"Margin Encode"
					]
				}
			}
		},
];
