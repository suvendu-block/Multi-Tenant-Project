1. Technology architecture
Layer	            Technology	                        Responsibility             Using or not 
Backend	            Node.js + Express + TypeScript	    API server                      yes 
ORM	                Prisma	                            Database access                 yes 
Database	        mongodb	                            Persistent data                 yes 
Cache	            Redis	                            Caching and sessions
Queue	            BullMQ	                            Background jobs
Messaging	        RabbitMQ	                        Service-to-service events
Cloud	            Coudniary	                        Infrastructure
Containerization	Docker	                            Application containers
CI/CD	            GitHub Actions	                    Automated deployment            yes 
Reverse proxy	    Nginx	                            Traffic routing                 yes 
Testing	            Jest + Supertest	                Automated API tests
Logging	            Pino	                            Structured logging              yes
Monitoring	        Sentry	                            Error tracking 