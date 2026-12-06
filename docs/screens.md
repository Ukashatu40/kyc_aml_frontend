# Screens

| Route                                          | Roles                     | Purpose                                                                    | States designed                             |
| ---------------------------------------------- | ------------------------- | -------------------------------------------------------------------------- | ------------------------------------------- |
| `/sign-in`                                     | public                    | Demo role picker (when `DEMO_MODE=true`)                                   | validation error, unavailable               |
| `/`                                            | staff                     | Welcome and a one-line system status                                       | loading, error                              |
| `/me`                                          | customer                  | Own verification, document upload, erasure request                         | none started, in progress, done             |
| `/customers`, `/customers/[id]`                | staff                     | Search, filters, risk gauge and recalculation, requests                    | empty, no match, error                      |
| `/requests`, `/requests/[id]`, `/requests/new` | staff (`new`: operations) | Follow a verification, upload documents, retry, escalate, officer decision | waiting on provider, needs review, rejected |
| `/queues/aml`                                  | officer                   | Sanctions matches: reveal, dispose, batch classify                         | empty views per disposition                 |
| `/queues/reviews`                              | officer                   | Requests held for a decision                                               | empty                                       |
| `/erasure`, `/erasure/[id]`                    | officer                   | Evaluate and execute erasure behind a typed confirmation                   | each erasure status                         |
| `/audit/[customerId]`                          | staff                     | Chain Rail, chain check, filters                                           | no events, no match, could not verify       |
| `/reports/rbi`                                 | staff                     | Inspection report from pasted ids, JSON download                           | invalid ids, too many                       |
| `/system`                                      | public                    | Provider and database health                                               | outage, simulated banner                    |
| `/forbidden`, not found, error                 | all                       | Plain-language dead ends with a way out                                    |                                             |

Responsive behaviour: tables become labelled stacks below 768 px, navigation folds behind a Menu
button, dialogs scroll within the viewport. Dark theme follows the system setting.
