import type { INodeProperties } from 'n8n-workflow';

export const swappingDescription: INodeProperties[] = [
                {
			"displayName": "Operation",
			"name": "operation",
			"type": "options",
			"noDataExpression": true,
			"displayOptions": {
				"show": {
					"resource": [
						"Swapping"
					]
				}
			},
			"options": [
				{
					"name": "Check Approval",
					"value": "Check Approval",
					"action": "Check swap approvals",
					"description": "Allows the requestor to check if the `walletAddress` has the required approval to transact the `token` up to the `amount` specified. If the `walletAddress` does not have the required approval, the response will include a transaction to approve the token spend. If the `walletAddress` has the required approval, the response will return the approval with a `null` value. If the parameter `includeGasInfo` is set to `true` and an approval is needed, then the response will include both the transaction and the gas fee for the approval transaction.\n\nCertain tokens may require that approval be reset before approving a new spend amount. If this condition is detected for the `walletAddress` and `token`, the response will include the necessary approval cancellation in the `cancel` paragraph. When `cancel` is not applicable, the paragraph will have a `null` value.",
					"routing": {
						"request": {
							"method": "POST",
							"url": "=/check_approval"
						}
					}
				},
				{
					"name": "Aggregator Quote",
					"value": "Aggregator Quote",
					"action": "Get a quote",
					"description": "Requests a quote according to the specified swap parameters. This endpoint may be used to get a quote for a swap, a bridge, or a wrap/unwrap. The resulting response includes a quote for the swap and the proposed route by which the quote was achieved. The response will also include estimated gas fees for the proposed quote route. If the proposed route is via a Uniswap Protocol pool, the response may include a permit2 message for the swapper to sign prior to making a /swap request. The proposed route will also be simulated. If the simulation fails, the response will include an error message or `txFailureReason`.\n\nCertain routing options may be whitelisted by the requestor through the use of the `protocols` field. Further, the requestor may ask for the best price route or for the fastest price route through the 'routingPreference' field. Note that the fastest price route refers to the speed with which a quote is returned, not the number of transactions that may be required to get from the input token and chain to the output token and chain. Further note that all `routingPreference` values except for `FASTEST` and `BEST_PRICE` are deprecated. For more information on the `protocols` and `routingPreference` fields, see the [Token Trading Workflow](https://uniswap-docs.readme.io/reference/trading-flow#swap-routing) explanation of Swap Routing.\n\nAPI integrators using this API for the benefit of customer end users may request a service fee be taken from the output token and deposited to a fee collection address. To request this, please reach out to your Uniswap Labs contact. This optional fee is associated to the API key and is always taken from the output token. Note if there is a fee and the `type` is `EXACT_INPUT`, the output amount quoted will **not** include the fee subtraction. If there is a fee and the `type` is `EXACT_OUTPUT`, the input amount quoted will **not** include the fee addition. Instead, in both cases, the fee will be recorded in the `aggregatedOutputs` field.\n\nNative ETH on UniswapX: UniswapX routes (e.g. `DUTCH_V2`, `DUTCH_V3`, `PRIORITY`) can use native ETH as the input token by setting `tokenIn` to the native currency address (e.g. `0x0000000000000000000000000000000000000000`) and passing `x-erc20eth-enabled: true`. Native ETH input on UniswapX requires wallet support for EIP-7914, a smart wallet activated on your desired network, and a sufficient native allowance (set via /swap_7702 if x-erc20eth-enabled header is set to `true`). If these requirements are not met, UniswapX quotes for native input may be omitted and the response may fall back to `CLASSIC` routing instead.\n\nSolana (chain ID 501000101) is accepted on this endpoint. Solana requests follow extra rules, and breaking one is a 400: both tokens must be base58 Solana mints (no cross-VM pairs); native SOL is passed as the wSOL mint `So11111111111111111111111111111111111111112`, never the `0x0` sentinel; `tokenIn` and `tokenOut` must be different mints; `type` must be `EXACT_INPUT`; `amount` must be a positive integer no larger than 18446744073709551615 (2^64 - 1), with no leading zeros; `slippageTolerance`, if set, must be at least 0.01 because it's forwarded as whole basis points (omit it for automatic slippage); `swapSource` and `enforceExactIn` aren't supported; `recipient` is only accepted when it equals `swapper`; and `integratorFees` takes at most one entry, with whole-number `bips` and a base58 `recipient`. The integrator fee is taken in SOL when the swapper can cover it, otherwise in the output token, and `outAmount` is already net of it; `appliedFee` says which, and is absent when the fee couldn't be applied. `swapper` is optional on Solana: without it the quote is price-only and has no `swapTransaction`. With a `swapper`, the response usually carries an unsigned transaction to sign and send to `/submit`; see `swapTransaction` for when it's left out. The execution venue's platform fee is additive on top of the integrator fee. Solana responses always return `permitData: null`. A 503 on a Solana quote means execution is temporarily unavailable; retry with backoff. A pair with no route is a 404 with `errorCode` `NoRouteFoundError`, as on EVM. While Solana is switched off on our side, including before it launches, Solana quotes are a 404 with `errorCode` `ResourceNotFound`. Solana quotes are also rate limited per API key (app sessions share one limit): going over the limit is a 429 with `errorCode` `TooManyRequests`. Retry with backoff. Unauthenticated callers get a 401, as on EVM. Fields that only apply to EVM routing (`protocols`, `routingPreference`, `autoSlippage`, `hooksOptions`, `spreadOptimization`, `urgency`, `permitAmount`, `generatePermitAsTransaction`, `walletExecutionContext`, `earnIntent`, `includeRouteCandidates`) are ignored on Solana.",
					"routing": {
						"request": {
							"method": "POST",
							"url": "=/quote"
						}
					}
				},
				{
					"name": "Post Order",
					"value": "Post Order",
					"action": "Create a gasless order",
					"description": "The order endpoint is used to submit a UniswapX intent. If the `routing` field in the response to a quote is any of `DUTCH_V2`, `DUTCH_V3`, `LIMIT_ORDER`, or `PRIORITY` this endpoint is used to submit your order to the UniswapX protocol to be filled by the filler network. These orders are gasless because the filler will pay the gas to complete the transaction.\n\nThe order will be validated and, if valid, will be submitted to the filler network. The network will try to fill the order at the quoted `startAmount`. If the order is not filled at the `startAmount` by the `deadline`, the amount will start decaying until the `endAmount` is reached. The order will remain `open` until it is either filled, canceled, or has expired by remaining unfilled beyond the `decayEndTime`.\n\nFor simplicity, the order request is identical to the quote response except for the addition of the signed permit.\n\nNative ETH on UniswapX: If the quote you are submitting uses native ETH as the input token (e.g. `tokenIn` is `0x0000000000000000000000000000000000000000`), include `x-erc20eth-enabled: true`. Native ETH input on UniswapX requires wallet support for EIP-7914 and sufficient native allowance. For 7702-delegated smart contract wallets, you can generate the required approval call(s) via `/swap_7702` when needed.",
					"routing": {
						"request": {
							"method": "POST",
							"url": "=/order"
						}
					}
				},
				{
					"name": "Get Order",
					"value": "Get Order",
					"action": "Get gasless order status",
					"description": "Retrieve one or more gasless orders filtered, optionally filered by query param(s). The request must at minimum include one of the following parameters: `orderId`, `orderIds`, `orderStatus`, `swapper`, or `filler`.",
					"routing": {
						"request": {
							"method": "GET",
							"url": "=/orders"
						}
					}
				},
				{
					"name": "Create Swap Transaction",
					"value": "Create Swap Transaction",
					"action": "Create swap calldata",
					"description": "Create the calldata for a swap transaction (including wrap/unwrap) against the Uniswap Protocols. If the `quote` parameter includes the fee parameters, then the calldata will include the fee disbursement. The gas estimates will be **more precise** when the the response calldata would be valid if submitted on-chain.",
					"routing": {
						"request": {
							"method": "POST",
							"url": "=/swap"
						}
					}
				},
				{
					"name": "Get Swaps",
					"value": "Get Swaps",
					"action": "Get swap status",
					"description": "Get the status of swap or bridge transactions. Accepts on-chain transaction hashes (`txHashes`), ERC-4337 userOperation hashes (`userOpHashes`), or both. At least one of the two must contain at least one item.",
					"routing": {
						"request": {
							"method": "GET",
							"url": "=/swaps"
						}
					}
				},
				{
					"name": "Get Limit Order Quote",
					"value": "Get Limit Order Quote",
					"action": "Get a limit order quote",
					"description": "Get a quote for a limit order according to the provided configuration.",
					"routing": {
						"request": {
							"method": "POST",
							"url": "=/limit_order_quote"
						}
					}
				},
				{
					"name": "Create Swap 4337 Transaction",
					"value": "Create Swap 4337 Transaction",
					"action": "Create swap ERC-4337 UserOperation",
					"description": "Builds and returns a partially-populated ERC-4337 v0.8 UserOperation for executing a swap (including wrap/unwrap and bridging) against the Uniswap Protocols. The response includes any required ERC-20 approval and Permit2 calls bundled into the UserOperation's `callData`. Paymaster fields are left empty for the wallet to populate via `pm_sponsorUserOperation` before signing and submitting to the bundler. The `signature` field contains a dummy value that the wallet must replace before submission.",
					"routing": {
						"request": {
							"method": "POST",
							"url": "=/swap_4337"
						}
					}
				},
				{
					"name": "Check Approval 4337",
					"value": "Check Approval 4337",
					"action": "Create approval ERC-4337 UserOperation",
					"description": "Builds and returns an ERC-4337 v0.8 UserOperation that performs the ERC-20 approval (and any required allowance reset) needed before a swap. Paymaster fields and `signature` are left for the client to populate. When `sponsorshipInfo.sponsored` is `true`, the approval is tagged for sponsorship and a `paymasterServiceContext` envelope is returned for the client to forward to the paymaster.",
					"routing": {
						"request": {
							"method": "POST",
							"url": "=/check_approval_4337"
						}
					}
				},
				{
					"name": "Submit",
					"value": "Submit",
					"action": "Submit a signed transaction",
					"description": "Submit a signed transaction for the chain family that `chainId` belongs to; `chainType` must name the same family. Solana (chainId `501000101`) is the only supported chain today; the signed transaction, `svmRequestId` and, when the quote returned one, `lastValidBlockHeight` must come from a prior Solana `/quote` `swapTransaction`. Call it with the same API key that requested the quote: requests authenticated any other way, or with a different key, are rejected with a 400 (`Invalid signed transaction`), the same response as a signed transaction that doesn't match the quoted one, or one the swapper hasn't signed. To check on a swap, send the same request again, up to 2 minutes after the first: it returns the result, or `UNKNOWN` while the outcome isn't known, and the swap doesn't run twice. The response status is `SUCCESS` or `FAILED`. A `FAILED` status is still a 200, and `failureReason` says whether the transaction failed onchain, never landed, or may still land. An EVM submit is a 400, because `chainType` must be `solana`; an EVM chain ID sent with a `solana` body, and Solana while its execution is switched off, get a 404. A 503 is retryable with the same request; see the 503 response. Solana submits are rate limited per API key (app sessions share one limit), on a budget separate from quotes: going over it is a 429 with `errorCode` `TooManyRequests`. Retry with backoff.",
					"routing": {
						"request": {
							"method": "POST",
							"url": "=/submit"
						}
					}
				}
			],
			"default": ""
		},
		{
			"displayName": "POST /check_approval",
			"name": "operation",
			"type": "notice",
			"typeOptions": {
				"theme": "info"
			},
			"default": "",
			"displayOptions": {
				"show": {
					"resource": [
						"Swapping"
					],
					"operation": [
						"Check Approval"
					]
				}
			}
		},
		{
			"displayName": "X Permit 2 Disabled",
			"name": "x-permit2-disabled",
			"description": "Disables the Permit2 approval flow. When set to `true`, `permitData` is returned as `null` and the header is forwarded to the routing layer for correct gas simulation against the Proxy Universal Router contract. When `false` or omitted, the standard Permit2 approval flow is used. This header is intended for integrators whose infrastructure uses a direct approval-then-swap pattern without Permit2.",
			"default": false,
			"type": "boolean",
			"routing": {
				"request": {
					"headers": {
						"x-permit2-disabled": "={{ $value }}"
					}
				}
			},
			"displayOptions": {
				"show": {
					"resource": [
						"Swapping"
					],
					"operation": [
						"Check Approval"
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
						"Swapping"
					],
					"operation": [
						"Check Approval"
					]
				}
			}
		},
		{
			"required": true,
			"displayName": "Wallet Address",
			"name": "walletAddress",
			"type": "string",
			"default": "",
			"description": "The wallet address which will be used to send the token.",
			"routing": {
				"send": {
					"property": "walletAddress",
					"propertyInDotNotation": false,
					"type": "body",
					"value": "={{ $value }}"
				}
			},
			"displayOptions": {
				"show": {
					"resource": [
						"Swapping"
					],
					"operation": [
						"Check Approval"
					]
				}
			}
		},
		{
			"required": true,
			"displayName": "Token",
			"name": "token",
			"type": "string",
			"default": "",
			"description": "The token which will be sent, specified by its token address.",
			"routing": {
				"send": {
					"property": "token",
					"propertyInDotNotation": false,
					"type": "body",
					"value": "={{ $value }}"
				}
			},
			"displayOptions": {
				"show": {
					"resource": [
						"Swapping"
					],
					"operation": [
						"Check Approval"
					]
				}
			}
		},
		{
			"required": true,
			"displayName": "Amount",
			"name": "amount",
			"type": "string",
			"default": "",
			"description": "The quantity of tokens denominated in the token's base units. (For example, for an ERC20 token one token is 1x10^18 base units. For one USDC token one token is 1x10^6 base units.) This value must be greater than 0.",
			"routing": {
				"send": {
					"property": "amount",
					"propertyInDotNotation": false,
					"type": "body",
					"value": "={{ $value }}"
				}
			},
			"displayOptions": {
				"show": {
					"resource": [
						"Swapping"
					],
					"operation": [
						"Check Approval"
					]
				}
			}
		},
		{
			"required": true,
			"displayName": "Chain ID",
			"name": "chainId",
			"type": "options",
			"default": 1,
			"description": "The unique ID of the blockchain.",
			"options": [
				{
					"name": "1",
					"value": 1
				},
				{
					"name": "10",
					"value": 10
				},
				{
					"name": "56",
					"value": 56
				},
				{
					"name": "130",
					"value": 130
				},
				{
					"name": "137",
					"value": 137
				},
				{
					"name": "143",
					"value": 143
				},
				{
					"name": "196",
					"value": 196
				},
				{
					"name": "324",
					"value": 324
				},
				{
					"name": "480",
					"value": 480
				},
				{
					"name": "1868",
					"value": 1868
				},
				{
					"name": "4217",
					"value": 4217
				},
				{
					"name": "4326",
					"value": 4326
				},
				{
					"name": "4663",
					"value": 4663
				},
				{
					"name": "5042",
					"value": 5042
				},
				{
					"name": "8453",
					"value": 8453
				},
				{
					"name": "10143",
					"value": 10143
				},
				{
					"name": "42161",
					"value": 42161
				},
				{
					"name": "42220",
					"value": 42220
				},
				{
					"name": "43114",
					"value": 43114
				},
				{
					"name": "57073",
					"value": 57073
				},
				{
					"name": "59144",
					"value": 59144
				},
				{
					"name": "81457",
					"value": 81457
				},
				{
					"name": "99901",
					"value": 99901
				},
				{
					"name": "7777777",
					"value": 7777777
				},
				{
					"name": "1301",
					"value": 1301
				},
				{
					"name": "84532",
					"value": 84532
				},
				{
					"name": "11155111",
					"value": 11155111
				}
			],
			"routing": {
				"send": {
					"property": "chainId",
					"propertyInDotNotation": false,
					"type": "body",
					"value": "={{ $value }}"
				}
			},
			"displayOptions": {
				"show": {
					"resource": [
						"Swapping"
					],
					"operation": [
						"Check Approval"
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
						"Swapping"
					],
					"operation": [
						"Check Approval"
					]
				}
			}
		},
		{
			"displayName": "Include Gas Info",
			"name": "includeGasInfo",
			"type": "boolean",
			"default": false,
			"description": "If set to `true`, the response will include the estimated gas fee for the proposed transaction.",
			"routing": {
				"send": {
					"property": "includeGasInfo",
					"propertyInDotNotation": false,
					"type": "body",
					"value": "={{ $value }}"
				}
			},
			"displayOptions": {
				"show": {
					"resource": [
						"Swapping"
					],
					"operation": [
						"Check Approval"
					]
				}
			}
		},
		{
			"displayName": "Token Out",
			"name": "tokenOut",
			"type": "string",
			"default": "",
			"description": "The token which will be received, specified by its token address.",
			"routing": {
				"send": {
					"property": "tokenOut",
					"propertyInDotNotation": false,
					"type": "body",
					"value": "={{ $value }}"
				}
			},
			"displayOptions": {
				"show": {
					"resource": [
						"Swapping"
					],
					"operation": [
						"Check Approval"
					]
				}
			}
		},
		{
			"displayName": "Token Out Chain ID",
			"name": "tokenOutChainId",
			"type": "options",
			"default": 1,
			"description": "The unique ID of the blockchain.",
			"options": [
				{
					"name": "1",
					"value": 1
				},
				{
					"name": "10",
					"value": 10
				},
				{
					"name": "56",
					"value": 56
				},
				{
					"name": "130",
					"value": 130
				},
				{
					"name": "137",
					"value": 137
				},
				{
					"name": "143",
					"value": 143
				},
				{
					"name": "196",
					"value": 196
				},
				{
					"name": "324",
					"value": 324
				},
				{
					"name": "480",
					"value": 480
				},
				{
					"name": "1868",
					"value": 1868
				},
				{
					"name": "4217",
					"value": 4217
				},
				{
					"name": "4326",
					"value": 4326
				},
				{
					"name": "4663",
					"value": 4663
				},
				{
					"name": "5042",
					"value": 5042
				},
				{
					"name": "8453",
					"value": 8453
				},
				{
					"name": "10143",
					"value": 10143
				},
				{
					"name": "42161",
					"value": 42161
				},
				{
					"name": "42220",
					"value": 42220
				},
				{
					"name": "43114",
					"value": 43114
				},
				{
					"name": "57073",
					"value": 57073
				},
				{
					"name": "59144",
					"value": 59144
				},
				{
					"name": "81457",
					"value": 81457
				},
				{
					"name": "99901",
					"value": 99901
				},
				{
					"name": "7777777",
					"value": 7777777
				},
				{
					"name": "1301",
					"value": 1301
				},
				{
					"name": "84532",
					"value": 84532
				},
				{
					"name": "11155111",
					"value": 11155111
				}
			],
			"routing": {
				"send": {
					"property": "tokenOutChainId",
					"propertyInDotNotation": false,
					"type": "body",
					"value": "={{ $value }}"
				}
			},
			"displayOptions": {
				"show": {
					"resource": [
						"Swapping"
					],
					"operation": [
						"Check Approval"
					]
				}
			}
		},
		{
			"displayName": "Quote",
			"name": "quote",
			"type": "json",
			"default": "{\n  \"chainId\": 1,\n  \"destinationChainId\": {},\n  \"input\": {\n    \"maximumAmount\": {}\n  },\n  \"output\": {\n    \"amount\": {},\n    \"recipient\": {},\n    \"minimumAmount\": {}\n  },\n  \"tradeType\": \"EXACT_INPUT\",\n  \"transactionRequest\": {\n    \"to\": {},\n    \"gasLimit\": {},\n    \"chainId\": {},\n    \"maxFeePerGas\": {},\n    \"maxPriorityFeePerGas\": {},\n    \"gasPrice\": {}\n  },\n  \"aggregatedOutputs\": [\n    {\n      \"token\": {},\n      \"amount\": {},\n      \"recipient\": {}\n    }\n  ]\n}",
			"routing": {
				"send": {
					"property": "quote",
					"propertyInDotNotation": false,
					"type": "body",
					"value": "={{ JSON.parse($value) }}"
				}
			},
			"displayOptions": {
				"show": {
					"resource": [
						"Swapping"
					],
					"operation": [
						"Check Approval"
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
						"Swapping"
					],
					"operation": [
						"Check Approval"
					]
				}
			}
		},
		{
			"displayName": "POST /quote",
			"name": "operation",
			"type": "notice",
			"typeOptions": {
				"theme": "info"
			},
			"default": "",
			"displayOptions": {
				"show": {
					"resource": [
						"Swapping"
					],
					"operation": [
						"Aggregator Quote"
					]
				}
			}
		},
		{
			"displayName": "X Universal Router Version",
			"name": "x-universal-router-version",
			"description": "The version of the Universal Router to use for the swap journey. *MUST* be consistent throughout the API calls.",
			"default": "2.1.2",
			"type": "options",
			"options": [
				{
					"name": "2 0",
					"value": "2.0"
				},
				{
					"name": "2 1 1",
					"value": "2.1.1"
				},
				{
					"name": "2 1 2",
					"value": "2.1.2"
				},
				{
					"name": "2 2 0",
					"value": "2.2.0"
				}
			],
			"routing": {
				"request": {
					"headers": {
						"x-universal-router-version": "={{ $value }}"
					}
				}
			},
			"displayOptions": {
				"show": {
					"resource": [
						"Swapping"
					],
					"operation": [
						"Aggregator Quote"
					]
				}
			}
		},
		{
			"displayName": "X Erc 20 Eth Enabled",
			"name": "x-erc20eth-enabled",
			"description": "Enable native ETH input support for UniswapX via ERC20-ETH (EIP-7914). When set to true and `tokenIn` is the native currency address (e.g. `0x0000000000000000000000000000000000000000`), the API may return UniswapX routes that spend native ETH for supported wallets.",
			"default": false,
			"type": "boolean",
			"routing": {
				"request": {
					"headers": {
						"x-erc20eth-enabled": "={{ $value }}"
					}
				}
			},
			"displayOptions": {
				"show": {
					"resource": [
						"Swapping"
					],
					"operation": [
						"Aggregator Quote"
					]
				}
			}
		},
		{
			"displayName": "X Permit 2 Disabled",
			"name": "x-permit2-disabled",
			"description": "Disables the Permit2 approval flow. When set to `true`, `permitData` is returned as `null` and the header is forwarded to the routing layer for correct gas simulation against the Proxy Universal Router contract. When `false` or omitted, the standard Permit2 approval flow is used. This header is intended for integrators whose infrastructure uses a direct approval-then-swap pattern without Permit2.",
			"default": false,
			"type": "boolean",
			"routing": {
				"request": {
					"headers": {
						"x-permit2-disabled": "={{ $value }}"
					}
				}
			},
			"displayOptions": {
				"show": {
					"resource": [
						"Swapping"
					],
					"operation": [
						"Aggregator Quote"
					]
				}
			}
		},
		{
			"displayName": "X Universal Router Swapsteps",
			"name": "x-universal-router-swapsteps",
			"description": "Opts the request into Universal Router SwapSteps mode. Additive and opt-in: when set to `true`, the response's `ClassicQuote` may include a `swapSteps[]` array describing the Universal Router step sequence (the inputs to `SwapRouter.encodeSwaps`). The field is only populated when the GuideStar quoter wins the hybrid quote race (broader coverage will follow once UniRoute's transformer ships). Omitting or setting `false` preserves the existing response shape.",
			"default": false,
			"type": "boolean",
			"routing": {
				"request": {
					"headers": {
						"x-universal-router-swapsteps": "={{ $value }}"
					}
				}
			},
			"displayOptions": {
				"show": {
					"resource": [
						"Swapping"
					],
					"operation": [
						"Aggregator Quote"
					]
				}
			}
		},
		{
			"displayName": "X API Experimental",
			"name": "x-api-experimental",
			"description": "Opts the query into experimental behaviors. The behaviors this header enables are not part of the stable API contract and change over time without notice. Use it only in consultation with Uniswap: it may break existing customer integrations, and it may return invalid calldata or otherwise negatively impact the end-user swap experience. Omitting the header or setting it to `false` preserves standard behavior.",
			"default": false,
			"type": "boolean",
			"routing": {
				"request": {
					"headers": {
						"x-api-experimental": "={{ $value }}"
					}
				}
			},
			"displayOptions": {
				"show": {
					"resource": [
						"Swapping"
					],
					"operation": [
						"Aggregator Quote"
					]
				}
			}
		},
		{
			"displayName": "X Bridge Swap Enabled",
			"name": "x-bridge-swap-enabled",
			"description": "Opts the quote into `BRIDGE_SWAP` routing: a cross-chain trade through one bridge provider where one leg is a Uniswap swap. `BRIDGE_SWAP` and `CHAINED` are separate products: send this header or `x-chained-actions-enabled`, not both. When set to `true`, the request never gets a `CHAINED` quote, even when `BRIDGE_SWAP` can't serve it (for example a swapper outside the rollout, a sell from a wallet without EIP-7702 delegation, an exact-output request, or no route), and with `RELAY` in `bridgeProviders` the response may be a `BRIDGE_SWAP` quote. Direct `BRIDGE` quotes and classic swaps still compete, though a `FASTEST` cross-chain request that could get `BRIDGE_SWAP` runs the full compliance checks. Omitting the header or setting it to `false` never returns `BRIDGE_SWAP`. `BRIDGE_SWAP` is never gas-sponsored.",
			"default": false,
			"type": "boolean",
			"routing": {
				"request": {
					"headers": {
						"x-bridge-swap-enabled": "={{ $value }}"
					}
				}
			},
			"displayOptions": {
				"show": {
					"resource": [
						"Swapping"
					],
					"operation": [
						"Aggregator Quote"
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
						"Swapping"
					],
					"operation": [
						"Aggregator Quote"
					]
				}
			}
		},
		{
			"required": true,
			"displayName": "Type",
			"name": "type",
			"type": "options",
			"default": "EXACT_INPUT",
			"description": "The handling of the `amount` field. `EXACT_INPUT` means the requester will send the specified `amount` of input tokens and get a quote with a variable quantity of output tokens. `EXACT_OUTPUT` means the requester will receive the specified `amount` of output tokens and get a quote with a variable quantity of input tokens.",
			"options": [
				{
					"name": "EXACT INPUT",
					"value": "EXACT_INPUT"
				},
				{
					"name": "EXACT OUTPUT",
					"value": "EXACT_OUTPUT"
				}
			],
			"routing": {
				"send": {
					"property": "type",
					"propertyInDotNotation": false,
					"type": "body",
					"value": "={{ $value }}"
				}
			},
			"displayOptions": {
				"show": {
					"resource": [
						"Swapping"
					],
					"operation": [
						"Aggregator Quote"
					]
				}
			}
		},
		{
			"required": true,
			"displayName": "Amount",
			"name": "amount",
			"type": "string",
			"default": "",
			"description": "The quantity of tokens denominated in the token's base units. (For example, for an ERC20 token one token is 1x10^18 base units. For one USDC token one token is 1x10^6 base units.) This value must be greater than 0.",
			"routing": {
				"send": {
					"property": "amount",
					"propertyInDotNotation": false,
					"type": "body",
					"value": "={{ $value }}"
				}
			},
			"displayOptions": {
				"show": {
					"resource": [
						"Swapping"
					],
					"operation": [
						"Aggregator Quote"
					]
				}
			}
		},
		{
			"required": true,
			"displayName": "Token In Chain ID",
			"name": "tokenInChainId",
			"type": "options",
			"default": 1,
			"description": "The unique ID of the blockchain. In addition to the EVM chains, the /quote endpoint accepts the Solana chain ID (501000101). Solana requests follow extra rules, and breaking one is a 400: both tokens must be base58 Solana mints (no cross-VM pairs); native SOL is passed as the wSOL mint `So11111111111111111111111111111111111111112`, never the `0x0` sentinel; `tokenIn` and `tokenOut` must be different mints; `type` must be `EXACT_INPUT`; `amount` must be a positive integer no larger than 18446744073709551615 (2^64 - 1), with no leading zeros; `slippageTolerance`, if set, must be at least 0.01 because it's forwarded as whole basis points (omit it for automatic slippage); `swapSource` and `enforceExactIn` aren't supported; `recipient` is only accepted when it equals `swapper`; and `integratorFees` takes at most one entry, with whole-number `bips` and a base58 `recipient`.",
			"options": [
				{
					"name": "1",
					"value": 1
				},
				{
					"name": "10",
					"value": 10
				},
				{
					"name": "56",
					"value": 56
				},
				{
					"name": "130",
					"value": 130
				},
				{
					"name": "137",
					"value": 137
				},
				{
					"name": "143",
					"value": 143
				},
				{
					"name": "196",
					"value": 196
				},
				{
					"name": "324",
					"value": 324
				},
				{
					"name": "480",
					"value": 480
				},
				{
					"name": "1868",
					"value": 1868
				},
				{
					"name": "4217",
					"value": 4217
				},
				{
					"name": "4326",
					"value": 4326
				},
				{
					"name": "4663",
					"value": 4663
				},
				{
					"name": "5042",
					"value": 5042
				},
				{
					"name": "8453",
					"value": 8453
				},
				{
					"name": "42161",
					"value": 42161
				},
				{
					"name": "42220",
					"value": 42220
				},
				{
					"name": "43114",
					"value": 43114
				},
				{
					"name": "57073",
					"value": 57073
				},
				{
					"name": "59144",
					"value": 59144
				},
				{
					"name": "81457",
					"value": 81457
				},
				{
					"name": "99901",
					"value": 99901
				},
				{
					"name": "7777777",
					"value": 7777777
				},
				{
					"name": "1301",
					"value": 1301
				},
				{
					"name": "84532",
					"value": 84532
				},
				{
					"name": "11155111",
					"value": 11155111
				},
				{
					"name": "501000101",
					"value": 501000101
				}
			],
			"routing": {
				"send": {
					"property": "tokenInChainId",
					"propertyInDotNotation": false,
					"type": "body",
					"value": "={{ $value }}"
				}
			},
			"displayOptions": {
				"show": {
					"resource": [
						"Swapping"
					],
					"operation": [
						"Aggregator Quote"
					]
				}
			}
		},
		{
			"required": true,
			"displayName": "Token Out Chain ID",
			"name": "tokenOutChainId",
			"type": "options",
			"default": 1,
			"description": "The unique ID of the blockchain. In addition to the EVM chains, the /quote endpoint accepts the Solana chain ID (501000101). Solana requests follow extra rules, and breaking one is a 400: both tokens must be base58 Solana mints (no cross-VM pairs); native SOL is passed as the wSOL mint `So11111111111111111111111111111111111111112`, never the `0x0` sentinel; `tokenIn` and `tokenOut` must be different mints; `type` must be `EXACT_INPUT`; `amount` must be a positive integer no larger than 18446744073709551615 (2^64 - 1), with no leading zeros; `slippageTolerance`, if set, must be at least 0.01 because it's forwarded as whole basis points (omit it for automatic slippage); `swapSource` and `enforceExactIn` aren't supported; `recipient` is only accepted when it equals `swapper`; and `integratorFees` takes at most one entry, with whole-number `bips` and a base58 `recipient`.",
			"options": [
				{
					"name": "1",
					"value": 1
				},
				{
					"name": "10",
					"value": 10
				},
				{
					"name": "56",
					"value": 56
				},
				{
					"name": "130",
					"value": 130
				},
				{
					"name": "137",
					"value": 137
				},
				{
					"name": "143",
					"value": 143
				},
				{
					"name": "196",
					"value": 196
				},
				{
					"name": "324",
					"value": 324
				},
				{
					"name": "480",
					"value": 480
				},
				{
					"name": "1868",
					"value": 1868
				},
				{
					"name": "4217",
					"value": 4217
				},
				{
					"name": "4326",
					"value": 4326
				},
				{
					"name": "4663",
					"value": 4663
				},
				{
					"name": "5042",
					"value": 5042
				},
				{
					"name": "8453",
					"value": 8453
				},
				{
					"name": "42161",
					"value": 42161
				},
				{
					"name": "42220",
					"value": 42220
				},
				{
					"name": "43114",
					"value": 43114
				},
				{
					"name": "57073",
					"value": 57073
				},
				{
					"name": "59144",
					"value": 59144
				},
				{
					"name": "81457",
					"value": 81457
				},
				{
					"name": "99901",
					"value": 99901
				},
				{
					"name": "7777777",
					"value": 7777777
				},
				{
					"name": "1301",
					"value": 1301
				},
				{
					"name": "84532",
					"value": 84532
				},
				{
					"name": "11155111",
					"value": 11155111
				},
				{
					"name": "501000101",
					"value": 501000101
				}
			],
			"routing": {
				"send": {
					"property": "tokenOutChainId",
					"propertyInDotNotation": false,
					"type": "body",
					"value": "={{ $value }}"
				}
			},
			"displayOptions": {
				"show": {
					"resource": [
						"Swapping"
					],
					"operation": [
						"Aggregator Quote"
					]
				}
			}
		},
		{
			"required": true,
			"displayName": "Token In",
			"name": "tokenIn",
			"type": "string",
			"default": "",
			"description": "The token which will be sent, specified by its token address: an EVM hex address, or a base58 Solana mint when the chain ID is Solana. The address family must match the chain ID's VM.",
			"routing": {
				"send": {
					"property": "tokenIn",
					"propertyInDotNotation": false,
					"type": "body",
					"value": "={{ $value }}"
				}
			},
			"displayOptions": {
				"show": {
					"resource": [
						"Swapping"
					],
					"operation": [
						"Aggregator Quote"
					]
				}
			}
		},
		{
			"required": true,
			"displayName": "Token Out",
			"name": "tokenOut",
			"type": "string",
			"default": "",
			"description": "The token which will be received, specified by its token address: an EVM hex address, or a base58 Solana mint when the chain ID is Solana. The address family must match the chain ID's VM.",
			"routing": {
				"send": {
					"property": "tokenOut",
					"propertyInDotNotation": false,
					"type": "body",
					"value": "={{ $value }}"
				}
			},
			"displayOptions": {
				"show": {
					"resource": [
						"Swapping"
					],
					"operation": [
						"Aggregator Quote"
					]
				}
			}
		},
		{
			"displayName": "Generate Permit As Transaction",
			"name": "generatePermitAsTransaction",
			"type": "boolean",
			"default": false,
			"description": "Indicates whether you want to receive a permit2 transaction to sign and submit onchain, or a permit message to sign. When set to `true`, the quote response returns the Permit2 as a calldata which the user signs and broadcasts. When set to `false` (the default), the quote response returns the Permit2 as a message which the user signs but does not need to broadcast. When using a 7702-delegated wallet, set this field to `true`. Except for this scenario, it is recommended that this field is set to false. Note that a Permit2 calldata (e.g. `true`), will provide indefinite permission for Permit2 to spend a token, in contrast to a Permit2 message (e.g. `false`) which is only valid for 30 days. Further, a Permit2 calldata (e.g. `true`) requires the user to pay gas to submit the transaction, whereas the Permit2 message (e.g. `false` ) does not require the user to submit a transaction and requires no gas.",
			"routing": {
				"send": {
					"property": "generatePermitAsTransaction",
					"propertyInDotNotation": false,
					"type": "body",
					"value": "={{ $value }}"
				}
			},
			"displayOptions": {
				"show": {
					"resource": [
						"Swapping"
					],
					"operation": [
						"Aggregator Quote"
					]
				}
			}
		},
		{
			"displayName": "Swapper",
			"name": "swapper",
			"type": "string",
			"default": "",
			"description": "The wallet address which will be used to send the token: an EVM hex address, or a base58 Solana address on Solana quotes. The address family must match the chain ID's VM. Required on every chain except Solana. On Solana it's optional: leave it out for a price-only quote with no `swapTransaction`.",
			"routing": {
				"send": {
					"property": "swapper",
					"propertyInDotNotation": false,
					"type": "body",
					"value": "={{ $value }}"
				}
			},
			"displayOptions": {
				"show": {
					"resource": [
						"Swapping"
					],
					"operation": [
						"Aggregator Quote"
					]
				}
			}
		},
		{
			"displayName": "Slippage Tolerance",
			"name": "slippageTolerance",
			"type": "number",
			"default": 0,
			"description": "The slippage tolerance as a percentage up to a maximum of two decimal places, between 0 and 100 (a value outside that range is rejected). This is the maximum acceptable output loss as a percentage: for exact-input trades, the minimum received is expectedOut × (1 - slippageTolerance); for exact-output trades, the maximum input is expectedIn × (1 + slippageTolerance).\n\nWhen submitting a quote, note that slippage tolerance works differently in UniswapX swaps where it does not set a limit on the Spread in an order.\n\nNote that if the trade type is `EXACT_INPUT`, then the slippage is in terms of the output token. If the trade type is `EXACT_OUTPUT`, then the slippage is in terms of the input token.\n\nWhen submitting a request, `slippageTolerance` may not be set when `autoSlippage` is defined. One of `slippageTolerance` or `autoSlippage` must be defined.",
			"routing": {
				"send": {
					"property": "slippageTolerance",
					"propertyInDotNotation": false,
					"type": "body",
					"value": "={{ $value }}"
				}
			},
			"displayOptions": {
				"show": {
					"resource": [
						"Swapping"
					],
					"operation": [
						"Aggregator Quote"
					]
				}
			}
		},
		{
			"displayName": "Auto Slippage",
			"name": "autoSlippage",
			"type": "options",
			"default": "DEFAULT",
			"description": "The auto slippage strategy to employ. For Uniswap Protocols (v2, v3, v4) the auto slippage will be automatically calculated when this field is set to `DEFAULT`. Auto slippage cannot be calculated for UniswapX swaps.\n\nNote that if the trade type is `EXACT_INPUT`, then the slippage is in terms of the output token. If the trade type is `EXACT_OUTPUT`, then the slippage is in terms of the input token.\n\nWhen submitting a request, `autoSlippage` may not be set when `slippageTolerance` is defined. One of `slippageTolerance` or `autoSlippage` must be defined.",
			"options": [
				{
					"name": "DEFAULT",
					"value": "DEFAULT"
				}
			],
			"routing": {
				"send": {
					"property": "autoSlippage",
					"propertyInDotNotation": false,
					"type": "body",
					"value": "={{ $value }}"
				}
			},
			"displayOptions": {
				"show": {
					"resource": [
						"Swapping"
					],
					"operation": [
						"Aggregator Quote"
					]
				}
			}
		},
		{
			"displayName": "Routing Preference",
			"name": "routingPreference",
			"type": "options",
			"default": "BEST_PRICE",
			"description": "The `routingPreference` specifies the preferred strategy to determine the quote. If the `routingPreference` is `BEST_PRICE`, then the quote will propose a route through the specified whitelisted protocols (or all, if none are specified) that provides the best price. When the `routingPreference` is `FASTEST`, the quote will propose the first route which is found to complete the swap.",
			"options": [
				{
					"name": "BEST PRICE",
					"value": "BEST_PRICE"
				},
				{
					"name": "FASTEST",
					"value": "FASTEST"
				}
			],
			"routing": {
				"send": {
					"property": "routingPreference",
					"propertyInDotNotation": false,
					"type": "body",
					"value": "={{ $value }}"
				}
			},
			"displayOptions": {
				"show": {
					"resource": [
						"Swapping"
					],
					"operation": [
						"Aggregator Quote"
					]
				}
			}
		},
		{
			"displayName": "Protocols",
			"name": "protocols",
			"type": "json",
			"default": "[\n  null\n]",
			"description": "The protocols to use for the swap/order. If the `protocols` field is defined, then you can only set the `routingPreference` to `BEST_PRICE`. Note that the value `UNISWAPX` is deprecated and will be removed in a future release.",
			"routing": {
				"send": {
					"property": "protocols",
					"propertyInDotNotation": false,
					"type": "body",
					"value": "={{ JSON.parse($value) }}"
				}
			},
			"displayOptions": {
				"show": {
					"resource": [
						"Swapping"
					],
					"operation": [
						"Aggregator Quote"
					]
				}
			}
		},
		{
			"displayName": "Hooks Options",
			"name": "hooksOptions",
			"type": "options",
			"default": "V4_HOOKS_INCLUSIVE",
			"description": "The hook options to use for V4 pool quotes. `V4_HOOKS_INCLUSIVE` will get quotes for V4 pools with or without hooks. `V4_HOOKS_ONLY` will only get quotes for V4 pools with hooks. `V4_NO_HOOKS` will only get quotes for V4 pools without hooks. Defaults to `V4_HOOKS_INCLUSIVE` if `V4` is included in `protocols` and `hookOptions` is not set. This field is ignored if `V4` is not passed in `protocols`.",
			"options": [
				{
					"name": "v4 HOOKS INCLUSIVE",
					"value": "V4_HOOKS_INCLUSIVE"
				},
				{
					"name": "v4 HOOKS ONLY",
					"value": "V4_HOOKS_ONLY"
				},
				{
					"name": "v4 NO HOOKS",
					"value": "V4_NO_HOOKS"
				}
			],
			"routing": {
				"send": {
					"property": "hooksOptions",
					"propertyInDotNotation": false,
					"type": "body",
					"value": "={{ $value }}"
				}
			},
			"displayOptions": {
				"show": {
					"resource": [
						"Swapping"
					],
					"operation": [
						"Aggregator Quote"
					]
				}
			}
		},
		{
			"displayName": "Spread Optimization",
			"name": "spreadOptimization",
			"type": "options",
			"default": "EXECUTION",
			"description": "For UniswapX swaps, when set to `EXECUTION`, quotes optimize for looser spreads at higher fill rates. When set to `PRICE`, quotes optimize for tighter spreads at lower fill rates. This field is not applicable to Uniswap Protocols (v2, v3, v4), bridging, or wrapping/unwrapping and will be ignored if set.",
			"options": [
				{
					"name": "EXECUTION",
					"value": "EXECUTION"
				},
				{
					"name": "PRICE",
					"value": "PRICE"
				}
			],
			"routing": {
				"send": {
					"property": "spreadOptimization",
					"propertyInDotNotation": false,
					"type": "body",
					"value": "={{ $value }}"
				}
			},
			"displayOptions": {
				"show": {
					"resource": [
						"Swapping"
					],
					"operation": [
						"Aggregator Quote"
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
						"Swapping"
					],
					"operation": [
						"Aggregator Quote"
					]
				}
			}
		},
		{
			"displayName": "Permit Amount",
			"name": "permitAmount",
			"type": "options",
			"default": "FULL",
			"description": "For Uniswap Protocols (v2, v3, v4) swaps, specify the input token spend allowance (e.g. quantity) to be set in the Permit2 permit. Applies to both the Permit2 message (`generatePermitAsTransaction: false`) and the Permit2 approval transaction (`generatePermitAsTransaction: true`). `FULL` can be used to specify an unlimited token quantity, and may prevent the wallet from needing to sign another permit for the same token in the future. `EXACT` bounds the allowance to the most the swap may spend: the input amount for exact-input trades, and the quoted input amount plus slippage tolerance for exact-output trades. Defaults to `FULL`.",
			"options": [
				{
					"name": "FULL",
					"value": "FULL"
				},
				{
					"name": "EXACT",
					"value": "EXACT"
				}
			],
			"routing": {
				"send": {
					"property": "permitAmount",
					"propertyInDotNotation": false,
					"type": "body",
					"value": "={{ $value }}"
				}
			},
			"displayOptions": {
				"show": {
					"resource": [
						"Swapping"
					],
					"operation": [
						"Aggregator Quote"
					]
				}
			}
		},
		{
			"displayName": "Recipient",
			"name": "recipient",
			"type": "string",
			"default": "",
			"description": "(optional) The wallet address which will receive the output of the swap. If not provided, the output is returned to the `swapper`. On Solana it must be a base58 address equal to `swapper`; any other recipient is rejected with a 400.",
			"routing": {
				"send": {
					"property": "recipient",
					"propertyInDotNotation": false,
					"type": "body",
					"value": "={{ $value }}"
				}
			},
			"displayOptions": {
				"show": {
					"resource": [
						"Swapping"
					],
					"operation": [
						"Aggregator Quote"
					]
				}
			}
		},
		{
			"displayName": "Integrator Fees",
			"name": "integratorFees",
			"type": "json",
			"default": "[\n  {}\n]",
			"description": "Optional integrator fees: up to 4 entries, on UniswapX and classic (Universal Router) routes and on direct bridges (`BRIDGE` routing). Solana requests take at most one entry, with whole-number `bips` and a base58 `recipient`. Each recipient may appear at most once, and the `bips` summed across all entries must not exceed 500 (5%). Multi-entry fees on a Universal Router route require router version 2.1.1 or later and are exact-input only. On a bridge the fees are paid from the output token on the destination chain, and a bridge that cannot pay them returns no quote. Omitting the field or passing an empty array means no integrator fee. Invalid fees return a 400 with `errorCode` `IntegratorFeesTooManyEntriesError`, `IntegratorFeeEntryExceedsMaxError`, `IntegratorFeesTotalExceedsMaxError`, or `InvalidIntegratorFeesError`.",
			"routing": {
				"send": {
					"property": "integratorFees",
					"propertyInDotNotation": false,
					"type": "body",
					"value": "={{ JSON.parse($value) }}"
				}
			},
			"displayOptions": {
				"show": {
					"resource": [
						"Swapping"
					],
					"operation": [
						"Aggregator Quote"
					]
				}
			}
		},
		{
			"displayName": "Wallet Execution Context",
			"name": "walletExecutionContext",
			"type": "json",
			"default": "{\n  \"properties\": {\n    \"walletInfo\": {}\n  }\n}",
			"description": "Wallet execution context based on CAIP-25 Standard. Provides information about wallet capabilities and scopes.",
			"routing": {
				"send": {
					"property": "walletExecutionContext",
					"propertyInDotNotation": false,
					"type": "body",
					"value": "={{ JSON.parse($value) }}"
				}
			},
			"displayOptions": {
				"show": {
					"resource": [
						"Swapping"
					],
					"operation": [
						"Aggregator Quote"
					]
				}
			}
		},
		{
			"displayName": "Earn Intent",
			"name": "earnIntent",
			"type": "json",
			"default": "{\n  \"chainId\": 1\n}",
			"description": "Earn vault intent supplied on /quote and repeated on /plan. Earn currently supports the allowlisted Mainnet Morpho vaults.",
			"routing": {
				"send": {
					"property": "earnIntent",
					"propertyInDotNotation": false,
					"type": "body",
					"value": "={{ JSON.parse($value) }}"
				}
			},
			"displayOptions": {
				"show": {
					"resource": [
						"Swapping"
					],
					"operation": [
						"Aggregator Quote"
					]
				}
			}
		},
		{
			"displayName": "Swap Source",
			"name": "swapSource",
			"type": "options",
			"default": "WALLET",
			"description": "Where the input tokens come from. Leave unset (or send \"WALLET\") to pull them from the swapper's wallet as usual. Send \"UNIVERSAL_ROUTER\" to get calldata that swaps whatever balance of the input token the Universal Router holds when it runs, for bridge-and-swap flows where a bridge deposits into the router and executes the swap in the same transaction. In this mode, quote on the destination chain, use `amount` as your estimate of what will arrive, and put the end user in `swapper`. Exact-input, single-chain, AMM-only swaps: `protocols` defaults to V2/V3/V4 and a UniswapX protocol is rejected with a 400. With a native input, V4 is left out of the route whenever V2 or V3 is allowed: the router can only spend native ETH through a route that first wraps it to WETH, and a V4 pool that takes native ETH directly can't be encoded. A V4-only request is routed as asked. The returned transaction has no `from` (the executing filler is unknown) and a `value` of \"0\"; with a native input the filler must attach the delivered ETH as msg.value. The output floor is fixed at quote time from `amount` minus `slippageTolerance`: if less than `amount` arrives, the whole balance is still swapped and must clear that floor, so a delivery short by more than the tolerance reverts even without `enforceExactIn`. Use a conservative `amount` or widen `slippageTolerance`. `generatePermitAsTransaction` is rejected with a 400. Works on both /quote and /swap. A failed simulation only refuses the request when the verdict applies to a router-funded fill: a revert, or a simulation that could not run. A slippage flag, or a failure to pull from the quoted swapper, still returns calldata. Read the guide before using it: https://developers.uniswap.org/docs/trading/swapping-api/start-building/integration-guide#swapping-funds-already-in-the-universal-router",
			"options": [
				{
					"name": "UNIVERSAL ROUTER",
					"value": "UNIVERSAL_ROUTER"
				},
				{
					"name": "WALLET",
					"value": "WALLET"
				}
			],
			"routing": {
				"send": {
					"property": "swapSource",
					"propertyInDotNotation": false,
					"type": "body",
					"value": "={{ $value }}"
				}
			},
			"displayOptions": {
				"show": {
					"resource": [
						"Swapping"
					],
					"operation": [
						"Aggregator Quote"
					]
				}
			}
		},
		{
			"displayName": "Enforce Exact In",
			"name": "enforceExactIn",
			"type": "boolean",
			"default": false,
			"description": "Only with swapSource \"UNIVERSAL_ROUTER\". Set it to true when your bridge guarantees how much will arrive; the calldata then checks the router's balance and reverts if it holds less than `amount`. Leave it off if `amount` is just an estimate, or a good fill can revert over a small shortfall. Details: https://developers.uniswap.org/docs/trading/swapping-api/start-building/integration-guide#swapping-funds-already-in-the-universal-router",
			"routing": {
				"send": {
					"property": "enforceExactIn",
					"propertyInDotNotation": false,
					"type": "body",
					"value": "={{ $value }}"
				}
			},
			"displayOptions": {
				"show": {
					"resource": [
						"Swapping"
					],
					"operation": [
						"Aggregator Quote"
					]
				}
			}
		},
		{
			"displayName": "Include Route Candidates",
			"name": "includeRouteCandidates",
			"type": "boolean",
			"default": true,
			"description": "When true, uniroute-backed classic quotes include routeCandidates — the top alternative routes considered, each with its whole-route amounts.",
			"routing": {
				"send": {
					"property": "includeRouteCandidates",
					"propertyInDotNotation": false,
					"type": "body",
					"value": "={{ $value }}"
				}
			},
			"displayOptions": {
				"show": {
					"resource": [
						"Swapping"
					],
					"operation": [
						"Aggregator Quote"
					]
				}
			}
		},
		{
			"displayName": "Bridge Providers",
			"name": "bridgeProviders",
			"type": "json",
			"default": "[\n  null\n]",
			"description": "The bridge vendors allowed to serve this request's bridge routes, whether a direct bridge or a leg of a chained quote. Omit to get ACROSS only: other vendors such as RELAY compete only when listed. An empty array is rejected. A FASTEST chained quote is estimated on Across, so it needs ACROSS in the list. When you list another vendor, approve a direct `BRIDGE` quote only after quoting, because the winning vendor decides the spender: pass the quote to `/check_approval` as `quote`, or approve its `approvalSpender`.",
			"routing": {
				"send": {
					"property": "bridgeProviders",
					"propertyInDotNotation": false,
					"type": "body",
					"value": "={{ JSON.parse($value) }}"
				}
			},
			"displayOptions": {
				"show": {
					"resource": [
						"Swapping"
					],
					"operation": [
						"Aggregator Quote"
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
						"Swapping"
					],
					"operation": [
						"Aggregator Quote"
					]
				}
			}
		},
		{
			"displayName": "POST /order",
			"name": "operation",
			"type": "notice",
			"typeOptions": {
				"theme": "info"
			},
			"default": "",
			"displayOptions": {
				"show": {
					"resource": [
						"Swapping"
					],
					"operation": [
						"Post Order"
					]
				}
			}
		},
		{
			"displayName": "X Erc 20 Eth Enabled",
			"name": "x-erc20eth-enabled",
			"description": "Enable native ETH input support for UniswapX via ERC20-ETH (EIP-7914). When set to true and `tokenIn` is the native currency address (e.g. `0x0000000000000000000000000000000000000000`), the API may return UniswapX routes that spend native ETH for supported wallets.",
			"default": false,
			"type": "boolean",
			"routing": {
				"request": {
					"headers": {
						"x-erc20eth-enabled": "={{ $value }}"
					}
				}
			},
			"displayOptions": {
				"show": {
					"resource": [
						"Swapping"
					],
					"operation": [
						"Post Order"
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
						"Swapping"
					],
					"operation": [
						"Post Order"
					]
				}
			}
		},
		{
			"required": true,
			"displayName": "Signature",
			"name": "signature",
			"type": "string",
			"default": "",
			"description": "The signed permit: a 65-byte hex signature (0x followed by 130 hex characters: r, s, v). 64-byte compact (EIP-2098) signatures and other lengths are not supported.",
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
						"Swapping"
					],
					"operation": [
						"Post Order"
					]
				}
			}
		},
		{
			"required": true,
			"displayName": "Quote",
			"name": "quote",
			"type": "json",
			"default": "{\n  \"orderInfo\": {\n    \"chainId\": 1,\n    \"additionalValidationContract\": \"0x0000000000000000000000000000000000000000\",\n    \"additionalValidationData\": \"0x\",\n    \"input\": {},\n    \"outputs\": [\n      {\n        \"startAmount\": {},\n        \"endAmount\": {},\n        \"recipient\": {}\n      }\n    ]\n  },\n  \"input\": {\n    \"token\": {},\n    \"maximumAmount\": {}\n  },\n  \"output\": {\n    \"amount\": {},\n    \"token\": {},\n    \"recipient\": {},\n    \"minimumAmount\": {}\n  },\n  \"aggregatedOutputs\": [\n    {\n      \"token\": {},\n      \"amount\": {},\n      \"recipient\": {}\n    }\n  ]\n}",
			"routing": {
				"send": {
					"property": "quote",
					"propertyInDotNotation": false,
					"type": "body",
					"value": "={{ JSON.parse($value) }}"
				}
			},
			"displayOptions": {
				"show": {
					"resource": [
						"Swapping"
					],
					"operation": [
						"Post Order"
					]
				}
			}
		},
		{
			"required": true,
			"displayName": "Routing",
			"name": "routing",
			"type": "options",
			"default": "CLASSIC",
			"description": "The routing for the proposed transaction.",
			"options": [
				{
					"name": "CLASSIC",
					"value": "CLASSIC"
				},
				{
					"name": "DUTCH LIMIT",
					"value": "DUTCH_LIMIT"
				},
				{
					"name": "DUTCH v2",
					"value": "DUTCH_V2"
				},
				{
					"name": "DUTCH v3",
					"value": "DUTCH_V3"
				},
				{
					"name": "BRIDGE",
					"value": "BRIDGE"
				},
				{
					"name": "LIMIT ORDER",
					"value": "LIMIT_ORDER"
				},
				{
					"name": "PRIORITY",
					"value": "PRIORITY"
				},
				{
					"name": "WRAP",
					"value": "WRAP"
				},
				{
					"name": "UNWRAP",
					"value": "UNWRAP"
				},
				{
					"name": "CHAINED",
					"value": "CHAINED"
				},
				{
					"name": "SVM SWAP",
					"value": "SVM_SWAP"
				},
				{
					"name": "BRIDGE SWAP",
					"value": "BRIDGE_SWAP"
				}
			],
			"routing": {
				"send": {
					"property": "routing",
					"propertyInDotNotation": false,
					"type": "body",
					"value": "={{ $value }}"
				}
			},
			"displayOptions": {
				"show": {
					"resource": [
						"Swapping"
					],
					"operation": [
						"Post Order"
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
						"Swapping"
					],
					"operation": [
						"Post Order"
					]
				}
			}
		},
		{
			"displayName": "GET /orders",
			"name": "operation",
			"type": "notice",
			"typeOptions": {
				"theme": "info"
			},
			"default": "",
			"displayOptions": {
				"show": {
					"resource": [
						"Swapping"
					],
					"operation": [
						"Get Order"
					]
				}
			}
		},
		{
			"displayName": "Order Type",
			"name": "orderType",
			"description": "The UniswapX order type to retrieve.",
			"default": "Dutch_V2",
			"type": "options",
			"options": [
				{
					"name": "Dutch v2",
					"value": "Dutch_V2"
				},
				{
					"name": "Dutch v3",
					"value": "Dutch_V3"
				},
				{
					"name": "Limit",
					"value": "Limit"
				},
				{
					"name": "Priority",
					"value": "Priority"
				}
			],
			"routing": {
				"send": {
					"type": "query",
					"property": "orderType",
					"value": "={{ $value }}",
					"propertyInDotNotation": false
				}
			},
			"displayOptions": {
				"show": {
					"resource": [
						"Swapping"
					],
					"operation": [
						"Get Order"
					]
				}
			}
		},
		{
			"displayName": "Order ID",
			"name": "orderId",
			"description": "A transaction hash for an order. `orderId` or `orderIds` must be provided, but not both.",
			"default": "",
			"type": "string",
			"routing": {
				"send": {
					"type": "query",
					"property": "orderId",
					"value": "={{ $value }}",
					"propertyInDotNotation": false
				}
			},
			"displayOptions": {
				"show": {
					"resource": [
						"Swapping"
					],
					"operation": [
						"Get Order"
					]
				}
			}
		},
		{
			"displayName": "Order Ids",
			"name": "orderIds",
			"description": "A list of comma separated orderIds (transaction hashes). `orderId` or `orderIds` must be provided, but not both.",
			"default": "",
			"type": "string",
			"routing": {
				"send": {
					"type": "query",
					"property": "orderIds",
					"value": "={{ $value }}",
					"propertyInDotNotation": false
				}
			},
			"displayOptions": {
				"show": {
					"resource": [
						"Swapping"
					],
					"operation": [
						"Get Order"
					]
				}
			}
		},
		{
			"displayName": "Limit",
			"name": "limit",
			"default": 0,
			"type": "number",
			"routing": {
				"send": {
					"type": "query",
					"property": "limit",
					"value": "={{ $value }}",
					"propertyInDotNotation": false
				}
			},
			"displayOptions": {
				"show": {
					"resource": [
						"Swapping"
					],
					"operation": [
						"Get Order"
					]
				}
			}
		},
		{
			"displayName": "Order Status",
			"name": "orderStatus",
			"description": "Filter by order status.",
			"default": "open",
			"type": "options",
			"options": [
				{
					"name": "Open",
					"value": "open"
				},
				{
					"name": "Expired",
					"value": "expired"
				},
				{
					"name": "Error",
					"value": "error"
				},
				{
					"name": "Cancelled",
					"value": "cancelled"
				},
				{
					"name": "Filled",
					"value": "filled"
				},
				{
					"name": "Unverified",
					"value": "unverified"
				},
				{
					"name": "Insufficient Funds",
					"value": "insufficient-funds"
				}
			],
			"routing": {
				"send": {
					"type": "query",
					"property": "orderStatus",
					"value": "={{ $value }}",
					"propertyInDotNotation": false
				}
			},
			"displayOptions": {
				"show": {
					"resource": [
						"Swapping"
					],
					"operation": [
						"Get Order"
					]
				}
			}
		},
		{
			"displayName": "Swapper",
			"name": "swapper",
			"description": "Filter by swapper address.",
			"default": "",
			"type": "string",
			"routing": {
				"send": {
					"type": "query",
					"property": "swapper",
					"value": "={{ $value }}",
					"propertyInDotNotation": false
				}
			},
			"displayOptions": {
				"show": {
					"resource": [
						"Swapping"
					],
					"operation": [
						"Get Order"
					]
				}
			}
		},
		{
			"displayName": "Sort Key",
			"name": "sortKey",
			"description": "Order the query results by the sort key.",
			"default": "createdAt",
			"type": "options",
			"options": [
				{
					"name": "Created At",
					"value": "createdAt"
				}
			],
			"routing": {
				"send": {
					"type": "query",
					"property": "sortKey",
					"value": "={{ $value }}",
					"propertyInDotNotation": false
				}
			},
			"displayOptions": {
				"show": {
					"resource": [
						"Swapping"
					],
					"operation": [
						"Get Order"
					]
				}
			}
		},
		{
			"displayName": "Sort",
			"name": "sort",
			"description": "Sort query. For example: `sort=gt(UNIX_TIMESTAMP)`, `sort=between(1675872827, 1675872930)`, or `lt(1675872930)`.",
			"default": "",
			"type": "string",
			"routing": {
				"send": {
					"type": "query",
					"property": "sort",
					"value": "={{ $value }}",
					"propertyInDotNotation": false
				}
			},
			"displayOptions": {
				"show": {
					"resource": [
						"Swapping"
					],
					"operation": [
						"Get Order"
					]
				}
			}
		},
		{
			"displayName": "Filler",
			"name": "filler",
			"description": "Filter by filler address.",
			"default": "",
			"type": "string",
			"routing": {
				"send": {
					"type": "query",
					"property": "filler",
					"value": "={{ $value }}",
					"propertyInDotNotation": false
				}
			},
			"displayOptions": {
				"show": {
					"resource": [
						"Swapping"
					],
					"operation": [
						"Get Order"
					]
				}
			}
		},
		{
			"displayName": "Cursor",
			"name": "cursor",
			"default": "",
			"type": "string",
			"routing": {
				"send": {
					"type": "query",
					"property": "cursor",
					"value": "={{ $value }}",
					"propertyInDotNotation": false
				}
			},
			"displayOptions": {
				"show": {
					"resource": [
						"Swapping"
					],
					"operation": [
						"Get Order"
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
						"Swapping"
					],
					"operation": [
						"Get Order"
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
						"Swapping"
					],
					"operation": [
						"Get Order"
					]
				}
			}
		},
		{
			"displayName": "POST /swap",
			"name": "operation",
			"type": "notice",
			"typeOptions": {
				"theme": "info"
			},
			"default": "",
			"displayOptions": {
				"show": {
					"resource": [
						"Swapping"
					],
					"operation": [
						"Create Swap Transaction"
					]
				}
			}
		},
		{
			"displayName": "X Universal Router Version",
			"name": "x-universal-router-version",
			"description": "The version of the Universal Router to use for the swap journey. *MUST* be consistent throughout the API calls.",
			"default": "2.1.2",
			"type": "options",
			"options": [
				{
					"name": "2 0",
					"value": "2.0"
				},
				{
					"name": "2 1 1",
					"value": "2.1.1"
				},
				{
					"name": "2 1 2",
					"value": "2.1.2"
				},
				{
					"name": "2 2 0",
					"value": "2.2.0"
				}
			],
			"routing": {
				"request": {
					"headers": {
						"x-universal-router-version": "={{ $value }}"
					}
				}
			},
			"displayOptions": {
				"show": {
					"resource": [
						"Swapping"
					],
					"operation": [
						"Create Swap Transaction"
					]
				}
			}
		},
		{
			"displayName": "X Permit 2 Disabled",
			"name": "x-permit2-disabled",
			"description": "Disables the Permit2 approval flow. When set to `true`, `permitData` is returned as `null` and the header is forwarded to the routing layer for correct gas simulation against the Proxy Universal Router contract. When `false` or omitted, the standard Permit2 approval flow is used. This header is intended for integrators whose infrastructure uses a direct approval-then-swap pattern without Permit2.",
			"default": false,
			"type": "boolean",
			"routing": {
				"request": {
					"headers": {
						"x-permit2-disabled": "={{ $value }}"
					}
				}
			},
			"displayOptions": {
				"show": {
					"resource": [
						"Swapping"
					],
					"operation": [
						"Create Swap Transaction"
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
						"Swapping"
					],
					"operation": [
						"Create Swap Transaction"
					]
				}
			}
		},
		{
			"required": true,
			"displayName": "Quote",
			"name": "quote",
			"type": "json",
			"default": "{\n  \"input\": {\n    \"maximumAmount\": {}\n  },\n  \"output\": {\n    \"amount\": {},\n    \"minimumAmount\": {}\n  },\n  \"chainId\": 1,\n  \"tradeType\": \"EXACT_INPUT\",\n  \"route\": [\n    [\n      {\n        \"type\": \"v2-pool\",\n        \"tokenIn\": {\n          \"address\": {},\n          \"chainId\": {},\n          \"sellFeeBps\": {}\n        },\n        \"tokenOut\": {},\n        \"reserve0\": {\n          \"token\": {}\n        },\n        \"reserve1\": {},\n        \"amountIn\": {},\n        \"amountOut\": {}\n      }\n    ]\n  ],\n  \"txFailureReasons\": [\n    null\n  ],\n  \"aggregatedOutputs\": [\n    {\n      \"token\": {},\n      \"amount\": {},\n      \"recipient\": {}\n    }\n  ],\n  \"swapSteps\": [\n    {\n      \"path\": [\n        null\n      ],\n      \"minHopPriceX36\": [\n        null\n      ]\n    }\n  ],\n  \"routeCandidates\": [\n    {}\n  ],\n  \"routeGraph\": {\n    \"pools\": [\n      {\n        \"tokenIn\": {},\n        \"tokenOut\": {}\n      }\n    ]\n  }\n}",
			"routing": {
				"send": {
					"property": "quote",
					"propertyInDotNotation": false,
					"type": "body",
					"value": "={{ JSON.parse($value) }}"
				}
			},
			"displayOptions": {
				"show": {
					"resource": [
						"Swapping"
					],
					"operation": [
						"Create Swap Transaction"
					]
				}
			}
		},
		{
			"displayName": "Signature",
			"name": "signature",
			"type": "string",
			"default": "",
			"description": "The signed permit.",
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
						"Swapping"
					],
					"operation": [
						"Create Swap Transaction"
					]
				}
			}
		},
		{
			"displayName": "Include Gas Info",
			"name": "includeGasInfo",
			"type": "boolean",
			"default": false,
			"description": "Use `refreshGasPrice` instead.",
			"routing": {
				"send": {
					"property": "includeGasInfo",
					"propertyInDotNotation": false,
					"type": "body",
					"value": "={{ $value }}"
				}
			},
			"displayOptions": {
				"show": {
					"resource": [
						"Swapping"
					],
					"operation": [
						"Create Swap Transaction"
					]
				}
			}
		},
		{
			"displayName": "Refresh Gas Price",
			"name": "refreshGasPrice",
			"type": "boolean",
			"default": false,
			"description": "If true, the gas price will be re-fetched from the network.",
			"routing": {
				"send": {
					"property": "refreshGasPrice",
					"propertyInDotNotation": false,
					"type": "body",
					"value": "={{ $value }}"
				}
			},
			"displayOptions": {
				"show": {
					"resource": [
						"Swapping"
					],
					"operation": [
						"Create Swap Transaction"
					]
				}
			}
		},
		{
			"displayName": "Simulate Transaction",
			"name": "simulateTransaction",
			"type": "boolean",
			"default": false,
			"description": "If true, the transaction will be simulated. If the simulation results on an onchain error, endpoint will return an error.",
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
						"Swapping"
					],
					"operation": [
						"Create Swap Transaction"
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
						"Swapping"
					],
					"operation": [
						"Create Swap Transaction"
					]
				}
			}
		},
		{
			"displayName": "Safety Mode",
			"name": "safetyMode",
			"type": "options",
			"default": "SAFE",
			"description": "Swap safety mode will automatically sweep the transaction for the native token and return it to the sender wallet address. This is to prevent accidental loss of funds in the event that the token amount is set in the transaction value instead of as part of the calldata.",
			"options": [
				{
					"name": "SAFE",
					"value": "SAFE"
				}
			],
			"routing": {
				"send": {
					"property": "safetyMode",
					"propertyInDotNotation": false,
					"type": "body",
					"value": "={{ $value }}"
				}
			},
			"displayOptions": {
				"show": {
					"resource": [
						"Swapping"
					],
					"operation": [
						"Create Swap Transaction"
					]
				}
			}
		},
		{
			"displayName": "Deadline",
			"name": "deadline",
			"type": "number",
			"default": 0,
			"description": "The unix timestamp at which the order will be reverted if not filled.",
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
						"Swapping"
					],
					"operation": [
						"Create Swap Transaction"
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
						"Swapping"
					],
					"operation": [
						"Create Swap Transaction"
					]
				}
			}
		},
		{
			"displayName": "Swap Source",
			"name": "swapSource",
			"type": "options",
			"default": "WALLET",
			"description": "Where the input tokens come from. Leave unset (or send \"WALLET\") to pull them from the swapper's wallet as usual. Send \"UNIVERSAL_ROUTER\" to get calldata that swaps whatever balance of the input token the Universal Router holds when it runs, for bridge-and-swap flows where a bridge deposits into the router and executes the swap in the same transaction. In this mode, quote on the destination chain, use `amount` as your estimate of what will arrive, and put the end user in `swapper`. Exact-input, single-chain, AMM-only swaps: `protocols` defaults to V2/V3/V4 and a UniswapX protocol is rejected with a 400. With a native input, V4 is left out of the route whenever V2 or V3 is allowed: the router can only spend native ETH through a route that first wraps it to WETH, and a V4 pool that takes native ETH directly can't be encoded. A V4-only request is routed as asked. The returned transaction has no `from` (the executing filler is unknown) and a `value` of \"0\"; with a native input the filler must attach the delivered ETH as msg.value. The output floor is fixed at quote time from `amount` minus `slippageTolerance`: if less than `amount` arrives, the whole balance is still swapped and must clear that floor, so a delivery short by more than the tolerance reverts even without `enforceExactIn`. Use a conservative `amount` or widen `slippageTolerance`. `generatePermitAsTransaction` is rejected with a 400. Works on both /quote and /swap. A failed simulation only refuses the request when the verdict applies to a router-funded fill: a revert, or a simulation that could not run. A slippage flag, or a failure to pull from the quoted swapper, still returns calldata. Read the guide before using it: https://developers.uniswap.org/docs/trading/swapping-api/start-building/integration-guide#swapping-funds-already-in-the-universal-router",
			"options": [
				{
					"name": "UNIVERSAL ROUTER",
					"value": "UNIVERSAL_ROUTER"
				},
				{
					"name": "WALLET",
					"value": "WALLET"
				}
			],
			"routing": {
				"send": {
					"property": "swapSource",
					"propertyInDotNotation": false,
					"type": "body",
					"value": "={{ $value }}"
				}
			},
			"displayOptions": {
				"show": {
					"resource": [
						"Swapping"
					],
					"operation": [
						"Create Swap Transaction"
					]
				}
			}
		},
		{
			"displayName": "Enforce Exact In",
			"name": "enforceExactIn",
			"type": "boolean",
			"default": false,
			"description": "Only with swapSource \"UNIVERSAL_ROUTER\". Set it to true when your bridge guarantees how much will arrive; the calldata then checks the router's balance and reverts if it holds less than `amount`. Leave it off if `amount` is just an estimate, or a good fill can revert over a small shortfall. Details: https://developers.uniswap.org/docs/trading/swapping-api/start-building/integration-guide#swapping-funds-already-in-the-universal-router",
			"routing": {
				"send": {
					"property": "enforceExactIn",
					"propertyInDotNotation": false,
					"type": "body",
					"value": "={{ $value }}"
				}
			},
			"displayOptions": {
				"show": {
					"resource": [
						"Swapping"
					],
					"operation": [
						"Create Swap Transaction"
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
						"Swapping"
					],
					"operation": [
						"Create Swap Transaction"
					]
				}
			}
		},
		{
			"displayName": "GET /swaps",
			"name": "operation",
			"type": "notice",
			"typeOptions": {
				"theme": "info"
			},
			"default": "",
			"displayOptions": {
				"show": {
					"resource": [
						"Swapping"
					],
					"operation": [
						"Get Swaps"
					]
				}
			}
		},
		{
			"displayName": "Tx Hashes",
			"name": "txHashes",
			"description": "On-chain transaction hashes. At least one of `txHashes` or `userOpHashes` must be provided.",
			"default": "[\n  \"0xc286f0adc6a9d6d26d6114df251d9b09d8bfafb2e00af5953193f6af92e110db\"\n]",
			"type": "json",
			"routing": {
				"send": {
					"type": "query",
					"property": "txHashes",
					"value": "={{ $value }}",
					"propertyInDotNotation": false
				}
			},
			"displayOptions": {
				"show": {
					"resource": [
						"Swapping"
					],
					"operation": [
						"Get Swaps"
					]
				}
			}
		},
		{
			"displayName": "User Op Hashes",
			"name": "userOpHashes",
			"description": "ERC-4337 UserOperation hashes. At least one of `txHashes` or `userOpHashes` must be provided.",
			"default": "[\n  \"0xd47b609961a02483c9516d1f326244357e7e0b1d91569ebb4d119dff17e47330\"\n]",
			"type": "json",
			"routing": {
				"send": {
					"type": "query",
					"property": "userOpHashes",
					"value": "={{ $value }}",
					"propertyInDotNotation": false
				}
			},
			"displayOptions": {
				"show": {
					"resource": [
						"Swapping"
					],
					"operation": [
						"Get Swaps"
					]
				}
			}
		},
		{
			"displayName": "Chain ID",
			"name": "chainId",
			"default": 1,
			"type": "options",
			"description": "The unique ID of the blockchain.",
			"options": [
				{
					"name": "1",
					"value": 1
				},
				{
					"name": "10",
					"value": 10
				},
				{
					"name": "56",
					"value": 56
				},
				{
					"name": "130",
					"value": 130
				},
				{
					"name": "137",
					"value": 137
				},
				{
					"name": "143",
					"value": 143
				},
				{
					"name": "196",
					"value": 196
				},
				{
					"name": "324",
					"value": 324
				},
				{
					"name": "480",
					"value": 480
				},
				{
					"name": "1868",
					"value": 1868
				},
				{
					"name": "4217",
					"value": 4217
				},
				{
					"name": "4326",
					"value": 4326
				},
				{
					"name": "4663",
					"value": 4663
				},
				{
					"name": "5042",
					"value": 5042
				},
				{
					"name": "8453",
					"value": 8453
				},
				{
					"name": "10143",
					"value": 10143
				},
				{
					"name": "42161",
					"value": 42161
				},
				{
					"name": "42220",
					"value": 42220
				},
				{
					"name": "43114",
					"value": 43114
				},
				{
					"name": "57073",
					"value": 57073
				},
				{
					"name": "59144",
					"value": 59144
				},
				{
					"name": "81457",
					"value": 81457
				},
				{
					"name": "99901",
					"value": 99901
				},
				{
					"name": "7777777",
					"value": 7777777
				},
				{
					"name": "1301",
					"value": 1301
				},
				{
					"name": "84532",
					"value": 84532
				},
				{
					"name": "11155111",
					"value": 11155111
				}
			],
			"routing": {
				"send": {
					"type": "query",
					"property": "chainId",
					"value": "={{ $value }}",
					"propertyInDotNotation": false
				}
			},
			"displayOptions": {
				"show": {
					"resource": [
						"Swapping"
					],
					"operation": [
						"Get Swaps"
					]
				}
			}
		},
		{
			"displayName": "Swapper",
			"name": "swapper",
			"description": "Filter by swapper address.",
			"default": "",
			"type": "string",
			"routing": {
				"send": {
					"type": "query",
					"property": "swapper",
					"value": "={{ $value }}",
					"propertyInDotNotation": false
				}
			},
			"displayOptions": {
				"show": {
					"resource": [
						"Swapping"
					],
					"operation": [
						"Get Swaps"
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
						"Swapping"
					],
					"operation": [
						"Get Swaps"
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
						"Swapping"
					],
					"operation": [
						"Get Swaps"
					]
				}
			}
		},
		{
			"displayName": "POST /limit_order_quote",
			"name": "operation",
			"type": "notice",
			"typeOptions": {
				"theme": "info"
			},
			"default": "",
			"displayOptions": {
				"show": {
					"resource": [
						"Swapping"
					],
					"operation": [
						"Get Limit Order Quote"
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
						"Swapping"
					],
					"operation": [
						"Get Limit Order Quote"
					]
				}
			}
		},
		{
			"required": true,
			"displayName": "Swapper",
			"name": "swapper",
			"type": "string",
			"default": "",
			"description": "(optional) The wallet address which will receive the output of the swap. If not provided, the output is returned to the `swapper`.",
			"routing": {
				"send": {
					"property": "swapper",
					"propertyInDotNotation": false,
					"type": "body",
					"value": "={{ $value }}"
				}
			},
			"displayOptions": {
				"show": {
					"resource": [
						"Swapping"
					],
					"operation": [
						"Get Limit Order Quote"
					]
				}
			}
		},
		{
			"displayName": "Limit Price",
			"name": "limitPrice",
			"type": "string",
			"default": "",
			"routing": {
				"send": {
					"property": "limitPrice",
					"propertyInDotNotation": false,
					"type": "body",
					"value": "={{ $value }}"
				}
			},
			"displayOptions": {
				"show": {
					"resource": [
						"Swapping"
					],
					"operation": [
						"Get Limit Order Quote"
					]
				}
			}
		},
		{
			"required": true,
			"displayName": "Amount",
			"name": "amount",
			"type": "string",
			"default": "",
			"description": "The quantity of tokens denominated in the token's base units. (For example, for an ERC20 token one token is 1x10^18 base units. For one USDC token one token is 1x10^6 base units.) This value must be greater than 0.",
			"routing": {
				"send": {
					"property": "amount",
					"propertyInDotNotation": false,
					"type": "body",
					"value": "={{ $value }}"
				}
			},
			"displayOptions": {
				"show": {
					"resource": [
						"Swapping"
					],
					"operation": [
						"Get Limit Order Quote"
					]
				}
			}
		},
		{
			"displayName": "Order Deadline",
			"name": "orderDeadline",
			"type": "number",
			"default": 0,
			"routing": {
				"send": {
					"property": "orderDeadline",
					"propertyInDotNotation": false,
					"type": "body",
					"value": "={{ $value }}"
				}
			},
			"displayOptions": {
				"show": {
					"resource": [
						"Swapping"
					],
					"operation": [
						"Get Limit Order Quote"
					]
				}
			}
		},
		{
			"required": true,
			"displayName": "Type",
			"name": "type",
			"type": "options",
			"default": "EXACT_INPUT",
			"description": "The handling of the `amount` field. `EXACT_INPUT` means the requester will send the specified `amount` of input tokens and get a quote with a variable quantity of output tokens. `EXACT_OUTPUT` means the requester will receive the specified `amount` of output tokens and get a quote with a variable quantity of input tokens.",
			"options": [
				{
					"name": "EXACT INPUT",
					"value": "EXACT_INPUT"
				},
				{
					"name": "EXACT OUTPUT",
					"value": "EXACT_OUTPUT"
				}
			],
			"routing": {
				"send": {
					"property": "type",
					"propertyInDotNotation": false,
					"type": "body",
					"value": "={{ $value }}"
				}
			},
			"displayOptions": {
				"show": {
					"resource": [
						"Swapping"
					],
					"operation": [
						"Get Limit Order Quote"
					]
				}
			}
		},
		{
			"required": true,
			"displayName": "Token In",
			"name": "tokenIn",
			"type": "string",
			"default": "",
			"description": "The token which will be sent, specified by its token address.",
			"routing": {
				"send": {
					"property": "tokenIn",
					"propertyInDotNotation": false,
					"type": "body",
					"value": "={{ $value }}"
				}
			},
			"displayOptions": {
				"show": {
					"resource": [
						"Swapping"
					],
					"operation": [
						"Get Limit Order Quote"
					]
				}
			}
		},
		{
			"required": true,
			"displayName": "Token Out",
			"name": "tokenOut",
			"type": "string",
			"default": "",
			"description": "The token which will be received, specified by its token address.",
			"routing": {
				"send": {
					"property": "tokenOut",
					"propertyInDotNotation": false,
					"type": "body",
					"value": "={{ $value }}"
				}
			},
			"displayOptions": {
				"show": {
					"resource": [
						"Swapping"
					],
					"operation": [
						"Get Limit Order Quote"
					]
				}
			}
		},
		{
			"required": true,
			"displayName": "Token In Chain ID",
			"name": "tokenInChainId",
			"type": "options",
			"default": 1,
			"description": "The unique ID of the blockchain.",
			"options": [
				{
					"name": "1",
					"value": 1
				},
				{
					"name": "10",
					"value": 10
				},
				{
					"name": "56",
					"value": 56
				},
				{
					"name": "130",
					"value": 130
				},
				{
					"name": "137",
					"value": 137
				},
				{
					"name": "143",
					"value": 143
				},
				{
					"name": "196",
					"value": 196
				},
				{
					"name": "324",
					"value": 324
				},
				{
					"name": "480",
					"value": 480
				},
				{
					"name": "1868",
					"value": 1868
				},
				{
					"name": "4217",
					"value": 4217
				},
				{
					"name": "4326",
					"value": 4326
				},
				{
					"name": "4663",
					"value": 4663
				},
				{
					"name": "5042",
					"value": 5042
				},
				{
					"name": "8453",
					"value": 8453
				},
				{
					"name": "10143",
					"value": 10143
				},
				{
					"name": "42161",
					"value": 42161
				},
				{
					"name": "42220",
					"value": 42220
				},
				{
					"name": "43114",
					"value": 43114
				},
				{
					"name": "57073",
					"value": 57073
				},
				{
					"name": "59144",
					"value": 59144
				},
				{
					"name": "81457",
					"value": 81457
				},
				{
					"name": "99901",
					"value": 99901
				},
				{
					"name": "7777777",
					"value": 7777777
				},
				{
					"name": "1301",
					"value": 1301
				},
				{
					"name": "84532",
					"value": 84532
				},
				{
					"name": "11155111",
					"value": 11155111
				}
			],
			"routing": {
				"send": {
					"property": "tokenInChainId",
					"propertyInDotNotation": false,
					"type": "body",
					"value": "={{ $value }}"
				}
			},
			"displayOptions": {
				"show": {
					"resource": [
						"Swapping"
					],
					"operation": [
						"Get Limit Order Quote"
					]
				}
			}
		},
		{
			"required": true,
			"displayName": "Token Out Chain ID",
			"name": "tokenOutChainId",
			"type": "options",
			"default": 1,
			"description": "The unique ID of the blockchain.",
			"options": [
				{
					"name": "1",
					"value": 1
				},
				{
					"name": "10",
					"value": 10
				},
				{
					"name": "56",
					"value": 56
				},
				{
					"name": "130",
					"value": 130
				},
				{
					"name": "137",
					"value": 137
				},
				{
					"name": "143",
					"value": 143
				},
				{
					"name": "196",
					"value": 196
				},
				{
					"name": "324",
					"value": 324
				},
				{
					"name": "480",
					"value": 480
				},
				{
					"name": "1868",
					"value": 1868
				},
				{
					"name": "4217",
					"value": 4217
				},
				{
					"name": "4326",
					"value": 4326
				},
				{
					"name": "4663",
					"value": 4663
				},
				{
					"name": "5042",
					"value": 5042
				},
				{
					"name": "8453",
					"value": 8453
				},
				{
					"name": "10143",
					"value": 10143
				},
				{
					"name": "42161",
					"value": 42161
				},
				{
					"name": "42220",
					"value": 42220
				},
				{
					"name": "43114",
					"value": 43114
				},
				{
					"name": "57073",
					"value": 57073
				},
				{
					"name": "59144",
					"value": 59144
				},
				{
					"name": "81457",
					"value": 81457
				},
				{
					"name": "99901",
					"value": 99901
				},
				{
					"name": "7777777",
					"value": 7777777
				},
				{
					"name": "1301",
					"value": 1301
				},
				{
					"name": "84532",
					"value": 84532
				},
				{
					"name": "11155111",
					"value": 11155111
				}
			],
			"routing": {
				"send": {
					"property": "tokenOutChainId",
					"propertyInDotNotation": false,
					"type": "body",
					"value": "={{ $value }}"
				}
			},
			"displayOptions": {
				"show": {
					"resource": [
						"Swapping"
					],
					"operation": [
						"Get Limit Order Quote"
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
						"Swapping"
					],
					"operation": [
						"Get Limit Order Quote"
					]
				}
			}
		},
		{
			"displayName": "POST /swap_4337",
			"name": "operation",
			"type": "notice",
			"typeOptions": {
				"theme": "info"
			},
			"default": "",
			"displayOptions": {
				"show": {
					"resource": [
						"Swapping"
					],
					"operation": [
						"Create Swap 4337 Transaction"
					]
				}
			}
		},
		{
			"displayName": "X Universal Router Version",
			"name": "x-universal-router-version",
			"description": "The version of the Universal Router to use for the swap journey. *MUST* be consistent throughout the API calls.",
			"default": "2.1.2",
			"type": "options",
			"options": [
				{
					"name": "2 0",
					"value": "2.0"
				},
				{
					"name": "2 1 1",
					"value": "2.1.1"
				},
				{
					"name": "2 1 2",
					"value": "2.1.2"
				},
				{
					"name": "2 2 0",
					"value": "2.2.0"
				}
			],
			"routing": {
				"request": {
					"headers": {
						"x-universal-router-version": "={{ $value }}"
					}
				}
			},
			"displayOptions": {
				"show": {
					"resource": [
						"Swapping"
					],
					"operation": [
						"Create Swap 4337 Transaction"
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
						"Swapping"
					],
					"operation": [
						"Create Swap 4337 Transaction"
					]
				}
			}
		},
		{
			"required": true,
			"displayName": "Quote",
			"name": "quote",
			"type": "json",
			"default": "{\n  \"input\": {\n    \"maximumAmount\": {}\n  },\n  \"output\": {\n    \"amount\": {},\n    \"minimumAmount\": {}\n  },\n  \"chainId\": 1,\n  \"tradeType\": \"EXACT_INPUT\",\n  \"route\": [\n    [\n      {\n        \"type\": \"v2-pool\",\n        \"tokenIn\": {\n          \"address\": {},\n          \"chainId\": {},\n          \"sellFeeBps\": {}\n        },\n        \"tokenOut\": {},\n        \"reserve0\": {\n          \"token\": {}\n        },\n        \"reserve1\": {},\n        \"amountIn\": {},\n        \"amountOut\": {}\n      }\n    ]\n  ],\n  \"txFailureReasons\": [\n    null\n  ],\n  \"aggregatedOutputs\": [\n    {\n      \"token\": {},\n      \"amount\": {},\n      \"recipient\": {}\n    }\n  ],\n  \"swapSteps\": [\n    {\n      \"path\": [\n        null\n      ],\n      \"minHopPriceX36\": [\n        null\n      ]\n    }\n  ],\n  \"routeCandidates\": [\n    {}\n  ],\n  \"routeGraph\": {\n    \"pools\": [\n      {\n        \"tokenIn\": {},\n        \"tokenOut\": {}\n      }\n    ]\n  }\n}",
			"routing": {
				"send": {
					"property": "quote",
					"propertyInDotNotation": false,
					"type": "body",
					"value": "={{ JSON.parse($value) }}"
				}
			},
			"displayOptions": {
				"show": {
					"resource": [
						"Swapping"
					],
					"operation": [
						"Create Swap 4337 Transaction"
					]
				}
			}
		},
		{
			"required": true,
			"displayName": "Sender",
			"name": "sender",
			"type": "string",
			"default": "",
			"description": "Smart account address that will execute the UserOperation.",
			"routing": {
				"send": {
					"property": "sender",
					"propertyInDotNotation": false,
					"type": "body",
					"value": "={{ $value }}"
				}
			},
			"displayOptions": {
				"show": {
					"resource": [
						"Swapping"
					],
					"operation": [
						"Create Swap 4337 Transaction"
					]
				}
			}
		},
		{
			"displayName": "Permit Data",
			"name": "permitData",
			"type": "json",
			"default": "{}",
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
						"Swapping"
					],
					"operation": [
						"Create Swap 4337 Transaction"
					]
				}
			}
		},
		{
			"displayName": "Deadline",
			"name": "deadline",
			"type": "number",
			"default": 0,
			"description": "The unix timestamp at which the order will be reverted if not filled.",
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
						"Swapping"
					],
					"operation": [
						"Create Swap 4337 Transaction"
					]
				}
			}
		},
		{
			"displayName": "Eip 7702 Auth",
			"name": "eip7702Auth",
			"type": "json",
			"default": "{}",
			"description": "Signed EIP-7702 authorization tuple.",
			"routing": {
				"send": {
					"property": "eip7702Auth",
					"propertyInDotNotation": false,
					"type": "body",
					"value": "={{ JSON.parse($value) }}"
				}
			},
			"displayOptions": {
				"show": {
					"resource": [
						"Swapping"
					],
					"operation": [
						"Create Swap 4337 Transaction"
					]
				}
			}
		},
		{
			"displayName": "Sponsorship Info",
			"name": "sponsorshipInfo",
			"type": "json",
			"default": "{\n  \"campaign\": {\n    \"allowances\": [\n      {}\n    ],\n    \"eligibleChains\": [\n      null\n    ]\n  },\n  \"sponsorMetadata\": {}\n}",
			"description": "Gas sponsorship information for the quoted swap. When `sponsored` is `true`, gas fees for executing this swap will be covered by the sponsor described in `sponsorMetadata`, under the campaign described in `campaign`. When `sponsored` is `false`, `rejectionReason` describes why sponsorship was not granted.",
			"routing": {
				"send": {
					"property": "sponsorshipInfo",
					"propertyInDotNotation": false,
					"type": "body",
					"value": "={{ JSON.parse($value) }}"
				}
			},
			"displayOptions": {
				"show": {
					"resource": [
						"Swapping"
					],
					"operation": [
						"Create Swap 4337 Transaction"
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
						"Swapping"
					],
					"operation": [
						"Create Swap 4337 Transaction"
					]
				}
			}
		},
		{
			"displayName": "POST /check_approval_4337",
			"name": "operation",
			"type": "notice",
			"typeOptions": {
				"theme": "info"
			},
			"default": "",
			"displayOptions": {
				"show": {
					"resource": [
						"Swapping"
					],
					"operation": [
						"Check Approval 4337"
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
						"Swapping"
					],
					"operation": [
						"Check Approval 4337"
					]
				}
			}
		},
		{
			"required": true,
			"displayName": "Sender",
			"name": "sender",
			"type": "string",
			"default": "",
			"description": "Smart account address that will execute the UserOperation.",
			"routing": {
				"send": {
					"property": "sender",
					"propertyInDotNotation": false,
					"type": "body",
					"value": "={{ $value }}"
				}
			},
			"displayOptions": {
				"show": {
					"resource": [
						"Swapping"
					],
					"operation": [
						"Check Approval 4337"
					]
				}
			}
		},
		{
			"required": true,
			"displayName": "Token",
			"name": "token",
			"type": "string",
			"default": "",
			"description": "The token which will be sent, specified by its token address.",
			"routing": {
				"send": {
					"property": "token",
					"propertyInDotNotation": false,
					"type": "body",
					"value": "={{ $value }}"
				}
			},
			"displayOptions": {
				"show": {
					"resource": [
						"Swapping"
					],
					"operation": [
						"Check Approval 4337"
					]
				}
			}
		},
		{
			"required": true,
			"displayName": "Amount",
			"name": "amount",
			"type": "string",
			"default": "",
			"description": "The quantity of tokens denominated in the token's base units. (For example, for an ERC20 token one token is 1x10^18 base units. For one USDC token one token is 1x10^6 base units.) This value must be greater than 0.",
			"routing": {
				"send": {
					"property": "amount",
					"propertyInDotNotation": false,
					"type": "body",
					"value": "={{ $value }}"
				}
			},
			"displayOptions": {
				"show": {
					"resource": [
						"Swapping"
					],
					"operation": [
						"Check Approval 4337"
					]
				}
			}
		},
		{
			"required": true,
			"displayName": "Chain ID",
			"name": "chainId",
			"type": "options",
			"default": 1,
			"description": "The unique ID of the blockchain.",
			"options": [
				{
					"name": "1",
					"value": 1
				},
				{
					"name": "10",
					"value": 10
				},
				{
					"name": "56",
					"value": 56
				},
				{
					"name": "130",
					"value": 130
				},
				{
					"name": "137",
					"value": 137
				},
				{
					"name": "143",
					"value": 143
				},
				{
					"name": "196",
					"value": 196
				},
				{
					"name": "324",
					"value": 324
				},
				{
					"name": "480",
					"value": 480
				},
				{
					"name": "1868",
					"value": 1868
				},
				{
					"name": "4217",
					"value": 4217
				},
				{
					"name": "4326",
					"value": 4326
				},
				{
					"name": "4663",
					"value": 4663
				},
				{
					"name": "5042",
					"value": 5042
				},
				{
					"name": "8453",
					"value": 8453
				},
				{
					"name": "10143",
					"value": 10143
				},
				{
					"name": "42161",
					"value": 42161
				},
				{
					"name": "42220",
					"value": 42220
				},
				{
					"name": "43114",
					"value": 43114
				},
				{
					"name": "57073",
					"value": 57073
				},
				{
					"name": "59144",
					"value": 59144
				},
				{
					"name": "81457",
					"value": 81457
				},
				{
					"name": "99901",
					"value": 99901
				},
				{
					"name": "7777777",
					"value": 7777777
				},
				{
					"name": "1301",
					"value": 1301
				},
				{
					"name": "84532",
					"value": 84532
				},
				{
					"name": "11155111",
					"value": 11155111
				}
			],
			"routing": {
				"send": {
					"property": "chainId",
					"propertyInDotNotation": false,
					"type": "body",
					"value": "={{ $value }}"
				}
			},
			"displayOptions": {
				"show": {
					"resource": [
						"Swapping"
					],
					"operation": [
						"Check Approval 4337"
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
						"Swapping"
					],
					"operation": [
						"Check Approval 4337"
					]
				}
			}
		},
		{
			"displayName": "Token Out",
			"name": "tokenOut",
			"type": "string",
			"default": "",
			"description": "The token which will be received, specified by its token address.",
			"routing": {
				"send": {
					"property": "tokenOut",
					"propertyInDotNotation": false,
					"type": "body",
					"value": "={{ $value }}"
				}
			},
			"displayOptions": {
				"show": {
					"resource": [
						"Swapping"
					],
					"operation": [
						"Check Approval 4337"
					]
				}
			}
		},
		{
			"displayName": "Token Out Chain ID",
			"name": "tokenOutChainId",
			"type": "options",
			"default": 1,
			"description": "The unique ID of the blockchain.",
			"options": [
				{
					"name": "1",
					"value": 1
				},
				{
					"name": "10",
					"value": 10
				},
				{
					"name": "56",
					"value": 56
				},
				{
					"name": "130",
					"value": 130
				},
				{
					"name": "137",
					"value": 137
				},
				{
					"name": "143",
					"value": 143
				},
				{
					"name": "196",
					"value": 196
				},
				{
					"name": "324",
					"value": 324
				},
				{
					"name": "480",
					"value": 480
				},
				{
					"name": "1868",
					"value": 1868
				},
				{
					"name": "4217",
					"value": 4217
				},
				{
					"name": "4326",
					"value": 4326
				},
				{
					"name": "4663",
					"value": 4663
				},
				{
					"name": "5042",
					"value": 5042
				},
				{
					"name": "8453",
					"value": 8453
				},
				{
					"name": "10143",
					"value": 10143
				},
				{
					"name": "42161",
					"value": 42161
				},
				{
					"name": "42220",
					"value": 42220
				},
				{
					"name": "43114",
					"value": 43114
				},
				{
					"name": "57073",
					"value": 57073
				},
				{
					"name": "59144",
					"value": 59144
				},
				{
					"name": "81457",
					"value": 81457
				},
				{
					"name": "99901",
					"value": 99901
				},
				{
					"name": "7777777",
					"value": 7777777
				},
				{
					"name": "1301",
					"value": 1301
				},
				{
					"name": "84532",
					"value": 84532
				},
				{
					"name": "11155111",
					"value": 11155111
				}
			],
			"routing": {
				"send": {
					"property": "tokenOutChainId",
					"propertyInDotNotation": false,
					"type": "body",
					"value": "={{ $value }}"
				}
			},
			"displayOptions": {
				"show": {
					"resource": [
						"Swapping"
					],
					"operation": [
						"Check Approval 4337"
					]
				}
			}
		},
		{
			"displayName": "Quote",
			"name": "quote",
			"type": "json",
			"default": "{\n  \"chainId\": 1,\n  \"destinationChainId\": {},\n  \"input\": {\n    \"maximumAmount\": {}\n  },\n  \"output\": {\n    \"amount\": {},\n    \"recipient\": {},\n    \"minimumAmount\": {}\n  },\n  \"tradeType\": \"EXACT_INPUT\",\n  \"transactionRequest\": {\n    \"to\": {},\n    \"gasLimit\": {},\n    \"chainId\": {},\n    \"maxFeePerGas\": {},\n    \"maxPriorityFeePerGas\": {},\n    \"gasPrice\": {}\n  },\n  \"aggregatedOutputs\": [\n    {\n      \"token\": {},\n      \"amount\": {},\n      \"recipient\": {}\n    }\n  ]\n}",
			"routing": {
				"send": {
					"property": "quote",
					"propertyInDotNotation": false,
					"type": "body",
					"value": "={{ JSON.parse($value) }}"
				}
			},
			"displayOptions": {
				"show": {
					"resource": [
						"Swapping"
					],
					"operation": [
						"Check Approval 4337"
					]
				}
			}
		},
		{
			"displayName": "Wallet Execution Context",
			"name": "walletExecutionContext",
			"type": "json",
			"default": "{\n  \"properties\": {\n    \"walletInfo\": {}\n  }\n}",
			"description": "Wallet execution context based on CAIP-25 Standard. Provides information about wallet capabilities and scopes.",
			"routing": {
				"send": {
					"property": "walletExecutionContext",
					"propertyInDotNotation": false,
					"type": "body",
					"value": "={{ JSON.parse($value) }}"
				}
			},
			"displayOptions": {
				"show": {
					"resource": [
						"Swapping"
					],
					"operation": [
						"Check Approval 4337"
					]
				}
			}
		},
		{
			"displayName": "Eip 7702 Auth",
			"name": "eip7702Auth",
			"type": "json",
			"default": "{}",
			"description": "Signed EIP-7702 authorization tuple.",
			"routing": {
				"send": {
					"property": "eip7702Auth",
					"propertyInDotNotation": false,
					"type": "body",
					"value": "={{ JSON.parse($value) }}"
				}
			},
			"displayOptions": {
				"show": {
					"resource": [
						"Swapping"
					],
					"operation": [
						"Check Approval 4337"
					]
				}
			}
		},
		{
			"displayName": "Sponsorship Info",
			"name": "sponsorshipInfo",
			"type": "json",
			"default": "{\n  \"campaign\": {\n    \"allowances\": [\n      {}\n    ],\n    \"eligibleChains\": [\n      null\n    ]\n  },\n  \"sponsorMetadata\": {}\n}",
			"description": "Gas sponsorship information for the quoted swap. When `sponsored` is `true`, gas fees for executing this swap will be covered by the sponsor described in `sponsorMetadata`, under the campaign described in `campaign`. When `sponsored` is `false`, `rejectionReason` describes why sponsorship was not granted.",
			"routing": {
				"send": {
					"property": "sponsorshipInfo",
					"propertyInDotNotation": false,
					"type": "body",
					"value": "={{ JSON.parse($value) }}"
				}
			},
			"displayOptions": {
				"show": {
					"resource": [
						"Swapping"
					],
					"operation": [
						"Check Approval 4337"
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
						"Swapping"
					],
					"operation": [
						"Check Approval 4337"
					]
				}
			}
		},
		{
			"displayName": "POST /submit",
			"name": "operation",
			"type": "notice",
			"typeOptions": {
				"theme": "info"
			},
			"default": "",
			"displayOptions": {
				"show": {
					"resource": [
						"Swapping"
					],
					"operation": [
						"Submit"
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
						"Swapping"
					],
					"operation": [
						"Submit"
					]
				}
			}
		},
		{
			"required": true,
			"displayName": "Chain ID",
			"name": "chainId",
			"type": "options",
			"default": 1,
			"description": "The unique ID of the blockchain. Accepts EVM chain IDs and `501000101` (Solana), but only Solana is executable today; an EVM chain ID sent with a `solana` body gets a 404.",
			"options": [
				{
					"name": "1",
					"value": 1
				},
				{
					"name": "10",
					"value": 10
				},
				{
					"name": "56",
					"value": 56
				},
				{
					"name": "130",
					"value": 130
				},
				{
					"name": "137",
					"value": 137
				},
				{
					"name": "143",
					"value": 143
				},
				{
					"name": "196",
					"value": 196
				},
				{
					"name": "324",
					"value": 324
				},
				{
					"name": "480",
					"value": 480
				},
				{
					"name": "1868",
					"value": 1868
				},
				{
					"name": "4217",
					"value": 4217
				},
				{
					"name": "4326",
					"value": 4326
				},
				{
					"name": "4663",
					"value": 4663
				},
				{
					"name": "5042",
					"value": 5042
				},
				{
					"name": "8453",
					"value": 8453
				},
				{
					"name": "10143",
					"value": 10143
				},
				{
					"name": "42161",
					"value": 42161
				},
				{
					"name": "42220",
					"value": 42220
				},
				{
					"name": "43114",
					"value": 43114
				},
				{
					"name": "57073",
					"value": 57073
				},
				{
					"name": "59144",
					"value": 59144
				},
				{
					"name": "81457",
					"value": 81457
				},
				{
					"name": "99901",
					"value": 99901
				},
				{
					"name": "7777777",
					"value": 7777777
				},
				{
					"name": "1301",
					"value": 1301
				},
				{
					"name": "84532",
					"value": 84532
				},
				{
					"name": "11155111",
					"value": 11155111
				},
				{
					"name": "501000101",
					"value": 501000101
				}
			],
			"routing": {
				"send": {
					"property": "chainId",
					"propertyInDotNotation": false,
					"type": "body",
					"value": "={{ $value }}"
				}
			},
			"displayOptions": {
				"show": {
					"resource": [
						"Swapping"
					],
					"operation": [
						"Submit"
					]
				}
			}
		},
		{
			"required": true,
			"displayName": "Chain Type",
			"name": "chainType",
			"type": "options",
			"default": "solana",
			"description": "Only `solana` is accepted today.",
			"options": [
				{
					"name": "Solana",
					"value": "solana"
				}
			],
			"routing": {
				"send": {
					"property": "chainType",
					"propertyInDotNotation": false,
					"type": "body",
					"value": "={{ $value }}"
				}
			},
			"displayOptions": {
				"show": {
					"resource": [
						"Swapping"
					],
					"operation": [
						"Submit"
					]
				}
			}
		},
		{
			"required": true,
			"displayName": "Signed Transaction",
			"name": "signedTransaction",
			"type": "string",
			"default": "",
			"description": "The base64-encoded signed transaction to submit. At most 2048 characters.",
			"routing": {
				"send": {
					"property": "signedTransaction",
					"propertyInDotNotation": false,
					"type": "body",
					"value": "={{ $value }}"
				}
			},
			"displayOptions": {
				"show": {
					"resource": [
						"Swapping"
					],
					"operation": [
						"Submit"
					]
				}
			}
		},
		{
			"required": true,
			"displayName": "Svm Request ID",
			"name": "svmRequestId",
			"type": "string",
			"default": "",
			"description": "The svmRequestId from the quote's transaction. Opaque; pass it back unchanged. Distinct from the TAPI requestId on the response.",
			"routing": {
				"send": {
					"property": "svmRequestId",
					"propertyInDotNotation": false,
					"type": "body",
					"value": "={{ $value }}"
				}
			},
			"displayOptions": {
				"show": {
					"resource": [
						"Swapping"
					],
					"operation": [
						"Submit"
					]
				}
			}
		},
		{
			"displayName": "Last Valid Block Height",
			"name": "lastValidBlockHeight",
			"type": "string",
			"default": "",
			"description": "The `lastValidBlockHeight` returned on the quote's `swapTransaction`, as a decimal integer string. Send it unchanged when the quote returned one, or leave it out; a different value is rejected. A quote that returned `expiresAt` has none, so don't send one.",
			"routing": {
				"send": {
					"property": "lastValidBlockHeight",
					"propertyInDotNotation": false,
					"type": "body",
					"value": "={{ $value }}"
				}
			},
			"displayOptions": {
				"show": {
					"resource": [
						"Swapping"
					],
					"operation": [
						"Submit"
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
						"Swapping"
					],
					"operation": [
						"Submit"
					]
				}
			}
		},
];
