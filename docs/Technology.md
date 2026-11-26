1. Technology architecture
Layer	            Technology	                        Responsibility
Backend	            Node.js + Express + TypeScript	    API server
ORM	                Prisma	                            Database access
Database	        mongodb	                            Persistent data
Cache	            Redis	                            Caching and sessions
Queue	            BullMQ	                            Background jobs
Messaging	        RabbitMQ	                        Service-to-service events
Cloud	            AWS	                                Infrastructure
Containerization	Docker	                            Application containers
CI/CD	            GitHub Actions	                    Automated deployment
Reverse proxy	    Nginx	                            Traffic routing
Testing	            Jest + Supertest	                Automated API tests
Logging	            Pino	                            Structured logging
Monitoring	        Sentry	                            Error tracking 