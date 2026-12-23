/**
 * The names the product uses for itself. Pure data, no imports, so the shell, the completion record, the PDF and
 * the film all read the same words.
 *
 *  - Databricks by Design: the learning platform.
 *  - Lakehouse Factory: the fictional factory the lessons use to explain data engineering.
 *  - Contoso: the fictional organization that owns and operates that factory.
 */
export const PRODUCT_NAME = "Databricks by Design";
export const ENVIRONMENT_NAME = "Lakehouse Factory";
export const ORGANIZATION_NAME = "Contoso";
/** "Contoso Lakehouse Factory": the fictional environment named in full. */
export const SCENARIO_NAME = `${ORGANIZATION_NAME} ${ENVIRONMENT_NAME}`;

/** The line printed on the completion record and in the film's closing sign. */
export const COMPLETED_LINE = "Learning Journey Completed";

/** Home page introduction: the platform, and the fictional place the lessons are set in. */
export const WELCOME_TEXT = `Welcome to ${PRODUCT_NAME}, an interactive learning platform that explores modern data engineering through the fictional ${SCENARIO_NAME}. Throughout the lessons, we’ll follow how data moves through the factory, from ingestion and processing to analytics, optimization, and production operations.`;

export const NOTICE = `${PRODUCT_NAME} is an independent educational project and is not officially affiliated with or endorsed by Databricks or Microsoft. ${ORGANIZATION_NAME} and the ${ENVIRONMENT_NAME} are fictional examples used for learning purposes.`;
